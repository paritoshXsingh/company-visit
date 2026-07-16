"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const crawler_service_1 = __importDefault(require("./crawler.service"));
const scraper_service_1 = __importDefault(require("./scraper.service"));
const url_1 = require("../utils/url");
const constants_1 = require("../utils/constants");
const email_extractor_1 = __importDefault(require("../extractors/email.extractor"));
const phone_extractor_1 = __importDefault(require("../extractors/phone.extractor"));
const address_extractor_1 = __importDefault(require("../extractors/address.extractor"));
const about_extractor_1 = __importDefault(require("../extractors/about.extractor"));
const logo_extractor_1 = __importDefault(require("../extractors/logo.extractor"));
const social_extractor_1 = __importDefault(require("../extractors/social.extractor"));
class CompanyService {
    async processCompany(company, browser) {
        const start = Date.now();
        const page = await browser.newPage();
        // A per-call object (not an instance field) so concurrent
        // calls don't clobber each other's reachability state.
        const context = { siteReachable: false };
        try {
            const result = await this.withTimeout(this.doWork(page, company, context), constants_1.BATCH_CONFIG.COMPANY_TIMEOUT_MS);
            console.log(`✓ ${company.companyName} (${this.elapsed(start)}s) [${result.status}]`);
            return result;
        }
        catch (error) {
            console.error(`✗ ${company.companyName} (${this.elapsed(start)}s)`);
            console.error(error instanceof Error ? error.message : error);
            return this.buildFailure(company, error, context.siteReachable);
        }
        finally {
            await page.close().catch(() => undefined);
        }
    }
    async doWork(page, company, context) {
        const website = await this.openWebsite(page, company.website);
        // Site opened successfully — record this immediately so
        // it survives even if a later timeout aborts everything
        // after this point (crawl/scrape taking too long, etc).
        context.siteReachable = true;
        const crawlTargets = await crawler_service_1.default.discoverPages(page, page.url());
        const pages = await scraper_service_1.default.scrape(page, crawlTargets);
        return this.buildResult(company, website, pages);
    }
    async withTimeout(promise, ms) {
        let timer;
        const timeout = new Promise((_, reject) => {
            timer = setTimeout(() => reject(new Error(`Timed out after ${ms}ms`)), ms);
        });
        try {
            return await Promise.race([promise, timeout]);
        }
        finally {
            clearTimeout(timer);
        }
    }
    async openWebsite(page, website) {
        const urls = [website, this.toggleProtocol(website)];
        for (const url of urls) {
            for (let attempt = 1; attempt <= constants_1.SCRAPER_CONFIG.RETRIES; attempt++) {
                try {
                    await page.goto(url, {
                        waitUntil: constants_1.SCRAPER_CONFIG.WAIT_UNTIL,
                        timeout: constants_1.SCRAPER_CONFIG.PAGE_TIMEOUT,
                    });
                    await page.waitForTimeout(constants_1.SCRAPER_CONFIG.WAIT_AFTER_LOAD);
                    return page.url();
                }
                catch (error) {
                    if (!this.isRecoverable(error)) {
                        break;
                    }
                    console.warn(`Retry ${attempt}/${constants_1.SCRAPER_CONFIG.RETRIES} -> ${url}`);
                }
            }
        }
        throw new Error("Unable to open website.");
    }
    isRecoverable(error) {
        if (!(error instanceof Error)) {
            return false;
        }
        const message = error.message.toLowerCase();
        return (message.includes("timeout") ||
            message.includes("connection") ||
            message.includes("reset") ||
            message.includes("http2") ||
            message.includes("temporarily"));
    }
    toggleProtocol(website) {
        if (website.startsWith("https://")) {
            return website.replace("https://", "http://");
        }
        if (website.startsWith("http://")) {
            return website.replace("http://", "https://");
        }
        return website;
    }
    buildResult(company, website, pages) {
        const emails = email_extractor_1.default.extract(pages);
        const phones = phone_extractor_1.default.extract(pages);
        const addresses = address_extractor_1.default.extract(pages);
        const about = about_extractor_1.default.extract(pages);
        const logoLink = logo_extractor_1.default.extract(pages);
        const social = social_extractor_1.default.extract(pages);
        const missingFields = [];
        if (!emails.length)
            missingFields.push("email");
        if (!phones.length)
            missingFields.push("phone");
        if (!addresses.length)
            missingFields.push("address");
        if (!logoLink)
            missingFields.push("logo");
        if (!about)
            missingFields.push("about");
        const fieldsFound = constants_1.STATUS_CONFIG.TOTAL_FIELDS - missingFields.length;
        const status = fieldsFound === constants_1.STATUS_CONFIG.TOTAL_FIELDS
            ? "SUCCESS"
            : fieldsFound >= constants_1.STATUS_CONFIG.PARTIAL_MIN_FIELDS
                ? "PARTIAL"
                : "FAILED";
        return {
            companyName: company.companyName,
            website,
            domain: (0, url_1.extractDomain)(website),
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
    buildFailure(company, error, siteReachable) {
        return {
            companyName: company.companyName,
            website: company.website,
            domain: (0, url_1.extractDomain)(company.website),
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
    elapsed(start) {
        return ((Date.now() - start) / 1000).toFixed(2);
    }
}
exports.default = new CompanyService();
