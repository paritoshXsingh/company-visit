import fs from "fs";
import path from "path";
import crypto from "crypto";
import pLimit from "p-limit";

import { BrowserService } from "./browser.service";
import companyService from "./company.service";
import jobService from "./job.service";

import {
    readCompaniesFromExcel,
    writeResultsToExcel,
} from "./excel.service";

import { CompanyInput, CompanyResult } from "../types/company";
import { BATCH_CONFIG } from "../utils/constants";

const OUTPUT_DIR = "output";

class BatchService {

    /**
     * Reads the excel, registers the job, and kicks off
     * processing in the background. Returns immediately.
     */
    public startJob(excelPath: string): string {

        const jobId = crypto.randomUUID();

        const companies = readCompaniesFromExcel(excelPath);

        if (!companies.length) {
            const job = jobService.create(jobId, 0);
            jobService.update(jobId, {
                status: "FAILED",
                error: "No valid companies found in the excel file.",
            });
            this.cleanupUpload(excelPath);
            return jobId;
        }

        jobService.create(jobId, companies.length);

        // Fire and forget — controller does not await this.
        this.runJob(jobId, companies, excelPath).catch(error => {
            jobService.update(jobId, {
                status: "FAILED",
                error: error instanceof Error ? error.message : "Unknown error",
            });
        });

        return jobId;

    }

    private async runJob(
        jobId: string,
        companies: CompanyInput[],
        excelPath: string
    ): Promise<void> {

        jobService.setStatus(jobId, "PROCESSING");

        const outputPath = path.resolve(OUTPUT_DIR, `results_${jobId}.xlsx`);

        jobService.update(jobId, { outputPath });

        const browser = new BrowserService();

        await browser.launch();

        // Dedupe identical website URLs within this run so we
        // don't scrape the exact same site twice.
        const siteCache = new Map<string, Promise<CompanyResult>>();

        const limit = pLimit(BATCH_CONFIG.CONCURRENCY);

        const results: CompanyResult[] = [];

        try {

            await Promise.all(
                companies.map(company =>
                    limit(async () => {

                        const result = await this.getOrScrape(
                            company,
                            browser,
                            siteCache
                        );

                        results.push(result);

                        this.recordProgress(jobId, result);

                        if (
                            results.length % BATCH_CONFIG.CHECKPOINT_EVERY === 0
                        ) {
                            this.safeCheckpoint(outputPath, results);
                        }

                    })
                )
            );

            this.finalizeOutput(jobId, outputPath, results);

        } finally {

            await browser.close();

            this.cleanupUpload(excelPath);

        }

    }

    private async getOrScrape(
        company: CompanyInput,
        browser: BrowserService,
        siteCache: Map<string, Promise<CompanyResult>>
    ): Promise<CompanyResult> {

        const key = company.website;

        let resultPromise = siteCache.get(key);

        if (!resultPromise) {
            resultPromise = companyService.processCompany(company, browser);
            siteCache.set(key, resultPromise);
        }

        const cached = await resultPromise;

        return { ...cached, companyName: company.companyName };

    }

    private recordProgress(jobId: string, result: CompanyResult): void {

        const job = jobService.get(jobId);

        if (!job) {
            return;
        }

        jobService.update(jobId, {
            completed: job.completed + 1,
            successCount:
                job.successCount + (result.status === "SUCCESS" ? 1 : 0),
            partialCount:
                job.partialCount + (result.status === "PARTIAL" ? 1 : 0),
            failedCount:
                job.failedCount + (result.status === "FAILED" ? 1 : 0),
        });

    }

    /**
     * Writes a checkpoint. Failures here must never crash the batch.
     */
    private safeCheckpoint(
        outputPath: string,
        results: CompanyResult[]
    ): void {

        try {
            writeResultsToExcel([...results], outputPath);
        } catch (error) {
            console.error("Checkpoint write failed:", error);
        }

    }

    /**
     * Writes the final result file. All processing already
     * succeeded at this point — every company was scraped — so
     * a failure here must never strand that work with nothing
     * to show for it. Falls back to raw JSON if the xlsx write
     * itself fails for some unforeseen reason.
     */
    private finalizeOutput(
        jobId: string,
        outputPath: string,
        results: CompanyResult[]
    ): void {

        try {

            writeResultsToExcel(results, outputPath);

            jobService.update(jobId, {
                status: "COMPLETED",
                outputPath,
            });

        } catch (writeError) {

            console.error("Final write failed:", writeError);

            const fallbackPath = outputPath.replace(/\.xlsx$/, ".json");

            try {

                fs.writeFileSync(
                    fallbackPath,
                    JSON.stringify(results, null, 2)
                );

                jobService.update(jobId, {
                    status: "COMPLETED",
                    outputPath: fallbackPath,
                    error:
                        "Excel write failed after processing; raw JSON provided instead.",
                });

            } catch (fallbackError) {

                console.error("Fallback JSON write also failed:", fallbackError);

                jobService.update(jobId, {
                    status: "FAILED",
                    error:
                        "All companies were processed, but writing the output file failed. Check server logs.",
                });

            }

        }

    }

    private cleanupUpload(excelPath: string): void {

        fs.unlink(excelPath, () => undefined);

    }

}

export default new BatchService();