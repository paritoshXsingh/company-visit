"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const constants_1 = require("../utils/constants");
class ScraperService {
    async scrape(page, targets) {
        const pages = [];
        for (const target of targets) {
            const pageData = await this.scrapeSinglePage(page, target);
            if (pageData) {
                pages.push(pageData);
            }
        }
        return pages;
    }
    async scrapeSinglePage(page, target) {
        try {
            const response = await page.goto(target.url, {
                waitUntil: constants_1.SCRAPER_CONFIG.WAIT_UNTIL,
                timeout: constants_1.SCRAPER_CONFIG.PAGE_TIMEOUT,
            });
            if (!response || !response.ok()) {
                return null;
            }
            await page.waitForTimeout(constants_1.SCRAPER_CONFIG.WAIT_AFTER_LOAD);
            return {
                url: page.url(),
                type: target.type,
                title: await page.title(),
                html: await page.content(),
                text: await page
                    .locator("body")
                    .innerText(),
            };
        }
        catch {
            return null;
        }
    }
}
exports.default = new ScraperService();
