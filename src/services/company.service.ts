import { Page } from "playwright";

import { BrowserService } from "./browser.service";
import crawlerService from "./crawler.service";
import scraperService from "./scraper.service";

import {
    CompanyInput,
    CompanyResult,
    CompanyStatus,
} from "../types/company";

import { PageData } from "../types/page";

import { extractDomain } from "../utils/url";

import {
    BATCH_CONFIG,
    SCRAPER_CONFIG,
    STATUS_CONFIG,
} from "../utils/constants";

import emailExtractor from "../extractors/email.extractor";
import phoneExtractor from "../extractors/phone.extractor";
import addressExtractor from "../extractors/address.extractor";
import aboutExtractor from "../extractors/about.extractor";
import logoExtractor from "../extractors/logo.extractor";
import socialExtractor from "../extractors/social.extractor";

interface RunContext {
    siteReachable: boolean;
}

class CompanyService {

    public async processCompany(
        company: CompanyInput,
        browser: BrowserService
    ): Promise<CompanyResult> {

        const start = Date.now();

        const page = await browser.newPage();

        // A per-call object (not an instance field) so concurrent
        // calls don't clobber each other's reachability state.
        const context: RunContext = { siteReachable: false };

        try {

            const result = await this.withTimeout(
                this.doWork(page, company, context),
                BATCH_CONFIG.COMPANY_TIMEOUT_MS
            );

            console.log(
                `✓ ${company.companyName} (${this.elapsed(start)}s) [${result.status}]`
            );

            return result;

        } catch (error) {

            console.error(
                `✗ ${company.companyName} (${this.elapsed(start)}s)`
            );

            console.error(error instanceof Error ? error.message : error);

            return this.buildFailure(company, error, context.siteReachable);

        } finally {

            await page.close().catch(() => undefined);

        }

    }

    private async doWork(
        page: Page,
        company: CompanyInput,
        context: RunContext
    ): Promise<CompanyResult> {

        const website = await this.openWebsite(page, company.website);

        // Site opened successfully — record this immediately so
        // it survives even if a later timeout aborts everything
        // after this point (crawl/scrape taking too long, etc).
        context.siteReachable = true;

        const crawlTargets = await crawlerService.discoverPages(
            page,
            page.url()
        );

        const pages = await scraperService.scrape(page, crawlTargets);

        return this.buildResult(company, website, pages);

    }

    private async withTimeout<T>(
        promise: Promise<T>,
        ms: number
    ): Promise<T> {

        let timer: NodeJS.Timeout;

        const timeout = new Promise<never>((_, reject) => {
            timer = setTimeout(
                () => reject(new Error(`Timed out after ${ms}ms`)),
                ms
            );
        });

        try {
            return await Promise.race([promise, timeout]);
        } finally {
            clearTimeout(timer!);
        }

    }

    private async openWebsite(
        page: Page,
        website: string
    ): Promise<string> {

        const urls = [website, this.toggleProtocol(website)];

        for (const url of urls) {

            for (
                let attempt = 1;
                attempt <= SCRAPER_CONFIG.RETRIES;
                attempt++
            ) {

                try {

                    await page.goto(url, {
                        waitUntil: SCRAPER_CONFIG.WAIT_UNTIL,
                        timeout: SCRAPER_CONFIG.PAGE_TIMEOUT,
                    });

                    await page.waitForTimeout(
                        SCRAPER_CONFIG.WAIT_AFTER_LOAD
                    );

                    return page.url();

                } catch (error) {

                    if (!this.isRecoverable(error)) {
                        break;
                    }

                    console.warn(
                        `Retry ${attempt}/${SCRAPER_CONFIG.RETRIES} -> ${url}`
                    );

                }

            }

        }

        throw new Error("Unable to open website.");

    }

    private isRecoverable(error: unknown): boolean {

        if (!(error instanceof Error)) {
            return false;
        }

        const message = error.message.toLowerCase();

        return (
            message.includes("timeout") ||
            message.includes("connection") ||
            message.includes("reset") ||
            message.includes("http2") ||
            message.includes("temporarily")
        );

    }

    private toggleProtocol(website: string): string {

        if (website.startsWith("https://")) {
            return website.replace("https://", "http://");
        }

        if (website.startsWith("http://")) {
            return website.replace("http://", "https://");
        }

        return website;

    }

    private buildResult(
        company: CompanyInput,
        website: string,
        pages: PageData[]
    ): CompanyResult {

        const emails = emailExtractor.extract(pages);
        const phones = phoneExtractor.extract(pages);
        const addresses = addressExtractor.extract(pages);
        const about = aboutExtractor.extract(pages);
        const logoLink = logoExtractor.extract(pages);
        const social = socialExtractor.extract(pages);

        const missingFields: string[] = [];

        if (!emails.length) missingFields.push("email");
        if (!phones.length) missingFields.push("phone");
        if (!addresses.length) missingFields.push("address");
        if (!logoLink) missingFields.push("logo");
        if (!about) missingFields.push("about");

        const fieldsFound = STATUS_CONFIG.TOTAL_FIELDS - missingFields.length;

        const status: CompanyStatus =
            fieldsFound === STATUS_CONFIG.TOTAL_FIELDS
                ? "SUCCESS"
                : fieldsFound >= STATUS_CONFIG.PARTIAL_MIN_FIELDS
                    ? "PARTIAL"
                    : "FAILED";

        return {
            companyName: company.companyName,
            website,
            domain: extractDomain(website),
            emails,
            phones,
            addresses,
            about,
            logoLink,
            social,
            status,
            siteReachable: true, // reaching buildResult means openWebsite succeeded
            missingFields,
            error: status === "FAILED" ? "Insufficient data found." : null,
        };

    }

    private buildFailure(
        company: CompanyInput,
        error: unknown,
        siteReachable: boolean
    ): CompanyResult {

        return {
            companyName: company.companyName,
            website: company.website,
            domain: extractDomain(company.website),
            emails: [],
            phones: [],
            addresses: [],
            logoLink: null,
            about: null,
            social: null,
            status: "FAILED",
            siteReachable,
            missingFields: ["email", "phone", "address", "logo", "about"],
            error: error instanceof Error ? error.message : "Unknown Error",
        };

    }

    private elapsed(start: number): string {
        return ((Date.now() - start) / 1000).toFixed(2);
    }

}

export default new CompanyService();