import { Page } from "playwright";

import browserService from "./browser.service";
import crawlerService from "./crawler.service";
import scraperService from "./scraper.service";

import {
    CompanyInput,
    CompanyResult,
} from "../types/company";

import { PageData } from "../types/page";

import { extractDomain } from "../utils/url";

import { SCRAPER_CONFIG } from "../utils/constants";

import emailExtractor from "../extractors/email.extractor";
import phoneExtractor from "../extractors/phone.extractor";
import addressExtractor from "../extractors/address.extractor";
import aboutExtractor from "../extractors/about.extractor";
import logoExtractor from "../extractors/logo.extractor";

class CompanyService {

    public async processCompany(
        company: CompanyInput
    ): Promise<CompanyResult> {

        const start = Date.now();

        const page = await browserService.newPage();

        try {

            const website =
                await this.openWebsite(
                    page,
                    company.website
                );

            const crawlTargets =
                await crawlerService.discoverPages(
                    page,
                    page.url()
                );

            const pages =
                await scraperService.scrape(
                    page,
                    crawlTargets
                );

            const elapsed =
                this.elapsed(start);

            console.log(
                `✓ ${company.companyName} (${elapsed}s)`
            );

            return this.buildSuccess(
                company,
                website,
                pages
            );

        } catch (error) {

            const elapsed =
                this.elapsed(start);

            console.error(
                `✗ ${company.companyName} (${elapsed}s)`
            );

            console.error(
                error instanceof Error
                    ? error.message
                    : error
            );

            return this.buildFailure(
                company,
                error
            );

        } finally {

            await page.close();

        }

    }

    /**
     * Opens website with retry and protocol fallback.
     */
    private async openWebsite(
        page: Page,
        website: string
    ): Promise<string> {

        const urls = [
            website,
            this.toggleProtocol(website),
        ];

        for (const url of urls) {

            for (
                let attempt = 1;
                attempt <= SCRAPER_CONFIG.RETRIES;
                attempt++
            ) {

                try {

                    await page.goto(url, {

                        waitUntil:
                            SCRAPER_CONFIG.WAIT_UNTIL,

                        timeout:
                            SCRAPER_CONFIG.PAGE_TIMEOUT,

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

        throw new Error(
            "Unable to open website."
        );

    }

    /**
     * Returns true if retry is worthwhile.
     */
    private isRecoverable(
        error: unknown
    ): boolean {

        if (!(error instanceof Error)) {
            return false;
        }

        const message =
            error.message.toLowerCase();

        return (

            message.includes("timeout") ||

            message.includes("connection") ||

            message.includes("reset") ||

            message.includes("http2") ||

            message.includes("temporarily")

        );

    }

    /**
     * Toggle between HTTP and HTTPS.
     */
    private toggleProtocol(
        website: string
    ): string {

        if (
            website.startsWith("https://")
        ) {

            return website.replace(
                "https://",
                "http://"
            );

        }

        if (
            website.startsWith("http://")
        ) {

            return website.replace(
                "http://",
                "https://"
            );

        }

        return website;

    }

    private buildSuccess(
        company: CompanyInput,
        website: string,
        pages: PageData[]
    ): CompanyResult {

        return {

            companyName:
                company.companyName,

            website,

            domain:
                extractDomain(website),

            email:
                emailExtractor.extract(
                    pages
                ),

            phone:
                phoneExtractor.extract(
                    pages
                ),

            address:
                addressExtractor.extract(
                    pages
                ),

            about:
                aboutExtractor.extract(
                    pages
                ),

            logoLink:
                logoExtractor.extract(
                    pages
                ),

            status: "SUCCESS",

            error: null,

        };

    }

    private buildFailure(
        company: CompanyInput,
        error: unknown
    ): CompanyResult {

        return {

            companyName:
                company.companyName,

            website:
                company.website,

            domain:
                extractDomain(
                    company.website
                ),

            email: null,

            phone: null,

            address: null,

            about: null,

            logoLink: null,

            status: "FAILED",

            error:
                error instanceof Error
                    ? error.message
                    : "Unknown Error",

        };

    }

    private elapsed(
        start: number
    ): string {

        return (
            (
                Date.now() - start
            ) / 1000
        ).toFixed(2);

    }

}

export default new CompanyService();