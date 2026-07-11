import {
    Browser,
    BrowserContext,
    chromium,
    Page,
} from "playwright";

import { BROWSER_CONFIG } from "../utils/constants";

class BrowserService {

    private browser: Browser | null = null;

    private context: BrowserContext | null = null;

    /**
     * Launch browser once.
     */
    public async launch(): Promise<void> {

        if (this.browser && this.context) {
            return;
        }

        this.browser = await chromium.launch({

            headless: BROWSER_CONFIG.HEADLESS,

        });

        this.context =
            await this.browser.newContext({

                viewport:
                    BROWSER_CONFIG.VIEWPORT,

                ignoreHTTPSErrors:
                    BROWSER_CONFIG.IGNORE_HTTPS_ERRORS,

                userAgent:
                    BROWSER_CONFIG.USER_AGENT,

            });

    }

    /**
     * Returns a fresh page.
     */
    public async newPage(): Promise<Page> {

        if (!this.context) {
            await this.launch();
        }

        return this.context!.newPage();

    }

    /**
     * Opens a page,
     * executes callback,
     * automatically closes page.
     */
    public async withPage<T>(
        callback: (page: Page) => Promise<T>
    ): Promise<T> {

        const page = await this.newPage();

        try {

            return await callback(page);

        } finally {

            await page.close();

        }

    }

    /**
     * Close browser.
     */
    public async close(): Promise<void> {

        try {

            await this.context?.close();

            await this.browser?.close();

        } finally {

            this.context = null;

            this.browser = null;

        }

    }

}

export default new BrowserService();