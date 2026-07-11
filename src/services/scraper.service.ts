import { Page } from "playwright";

import {
    CrawlTarget,
    PageData,
} from "../types/page";

import { SCRAPER_CONFIG } from "../utils/constants";

class ScraperService {

    public async scrape(
        page: Page,
        targets: CrawlTarget[]
    ): Promise<PageData[]> {

        const pages: PageData[] = [];

        for (const target of targets) {

            const pageData =
                await this.scrapeSinglePage(
                    page,
                    target
                );

            if (pageData) {
                pages.push(pageData);
            }

        }

        return pages;

    }

    private async scrapeSinglePage(
        page: Page,
        target: CrawlTarget
    ): Promise<PageData | null> {

        try {

            const response =
                await page.goto(
                    target.url,
                    {
                        waitUntil:
                            SCRAPER_CONFIG.WAIT_UNTIL,

                        timeout:
                            SCRAPER_CONFIG.PAGE_TIMEOUT,
                    }
                );

            if (!response || !response.ok()) {
                return null;
            }

            await page.waitForTimeout(
                SCRAPER_CONFIG.WAIT_AFTER_LOAD
            );

            return {

                url: page.url(),

                type: target.type,

                title: await page.title(),

                html: await page.content(),

                text:
                    await page
                        .locator("body")
                        .innerText(),

            };

        } catch {

            return null;

        }

    }

}

export default new ScraperService();