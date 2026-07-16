"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const crypto_1 = __importDefault(require("crypto"));
const p_limit_1 = __importDefault(require("p-limit"));
const browser_service_1 = require("./browser.service");
const company_service_1 = __importDefault(require("./company.service"));
const job_service_1 = __importDefault(require("./job.service"));
const excel_service_1 = require("./excel.service");
const constants_1 = require("../utils/constants");
const OUTPUT_DIR = "output";
class BatchService {
    /**
     * Reads the excel, registers the job, and kicks off
     * processing in the background. Returns immediately.
     */
    startJob(excelPath) {
        const jobId = crypto_1.default.randomUUID();
        const companies = (0, excel_service_1.readCompaniesFromExcel)(excelPath);
        if (!companies.length) {
            const job = job_service_1.default.create(jobId, 0);
            job_service_1.default.update(jobId, {
                status: "FAILED",
                error: "No valid companies found in the excel file.",
            });
            this.cleanupUpload(excelPath);
            return jobId;
        }
        job_service_1.default.create(jobId, companies.length);
        // Fire and forget — controller does not await this.
        this.runJob(jobId, companies, excelPath).catch(error => {
            job_service_1.default.update(jobId, {
                status: "FAILED",
                error: error instanceof Error ? error.message : "Unknown error",
            });
        });
        return jobId;
    }
    async runJob(jobId, companies, excelPath) {
        job_service_1.default.setStatus(jobId, "PROCESSING");
        const outputPath = path_1.default.resolve(OUTPUT_DIR, `results_${jobId}.xlsx`);
        job_service_1.default.update(jobId, { outputPath });
        const browser = new browser_service_1.BrowserService();
        await browser.launch();
        // Dedupe identical website URLs within this run so we
        // don't scrape the exact same site twice.
        const siteCache = new Map();
        const limit = (0, p_limit_1.default)(constants_1.BATCH_CONFIG.CONCURRENCY);
        const results = [];
        try {
            await Promise.all(companies.map(company => limit(async () => {
                const result = await this.getOrScrape(company, browser, siteCache);
                results.push(result);
                this.recordProgress(jobId, result);
                if (results.length % constants_1.BATCH_CONFIG.CHECKPOINT_EVERY === 0) {
                    this.safeCheckpoint(outputPath, results);
                }
            })));
            this.finalizeOutput(jobId, outputPath, results);
        }
        finally {
            await browser.close();
            this.cleanupUpload(excelPath);
        }
    }
    async getOrScrape(company, browser, siteCache) {
        const key = company.website;
        let resultPromise = siteCache.get(key);
        if (!resultPromise) {
            resultPromise = company_service_1.default.processCompany(company, browser);
            siteCache.set(key, resultPromise);
        }
        const cached = await resultPromise;
        return { ...cached, companyName: company.companyName };
    }
    recordProgress(jobId, result) {
        const job = job_service_1.default.get(jobId);
        if (!job) {
            return;
        }
        job_service_1.default.update(jobId, {
            completed: job.completed + 1,
            successCount: job.successCount + (result.status === "SUCCESS" ? 1 : 0),
            partialCount: job.partialCount + (result.status === "PARTIAL" ? 1 : 0),
            failedCount: job.failedCount + (result.status === "FAILED" ? 1 : 0),
        });
    }
    /**
     * Writes a checkpoint. Failures here must never crash the batch.
     */
    safeCheckpoint(outputPath, results) {
        try {
            (0, excel_service_1.writeResultsToExcel)([...results], outputPath);
        }
        catch (error) {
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
    finalizeOutput(jobId, outputPath, results) {
        try {
            (0, excel_service_1.writeResultsToExcel)(results, outputPath);
            job_service_1.default.update(jobId, {
                status: "COMPLETED",
                outputPath,
            });
        }
        catch (writeError) {
            console.error("Final write failed:", writeError);
            const fallbackPath = outputPath.replace(/\.xlsx$/, ".json");
            try {
                fs_1.default.writeFileSync(fallbackPath, JSON.stringify(results, null, 2));
                job_service_1.default.update(jobId, {
                    status: "COMPLETED",
                    outputPath: fallbackPath,
                    error: "Excel write failed after processing; raw JSON provided instead.",
                });
            }
            catch (fallbackError) {
                console.error("Fallback JSON write also failed:", fallbackError);
                job_service_1.default.update(jobId, {
                    status: "FAILED",
                    error: "All companies were processed, but writing the output file failed. Check server logs.",
                });
            }
        }
    }
    cleanupUpload(excelPath) {
        fs_1.default.unlink(excelPath, () => undefined);
    }
}
exports.default = new BatchService();
