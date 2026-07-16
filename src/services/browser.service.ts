import {
    Browser,
    BrowserContext,
    chromium,
    Page,
} from "playwright";

import { BROWSER_CONFIG } from "../utils/constants";

export class BrowserService {

    private browser: Browser | null = null;

    private context: BrowserContext | null = null;

    public async launch(): Promise<void> {

        if (this.browser && this.context) {
            return;
        }

        this.browser = await chromium.launch({
            headless: BROWSER_CONFIG.HEADLESS,
        });

        this.context = await this.browser.newContext({
            viewport: BROWSER_CONFIG.VIEWPORT,
            ignoreHTTPSErrors: BROWSER_CONFIG.IGNORE_HTTPS_ERRORS,
            userAgent: BROWSER_CONFIG.USER_AGENT,
        });

    }

    public async newPage(): Promise<Page> {

        if (!this.context) {
            await this.launch();
        }

        return this.context!.newPage();

    }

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

export default BrowserService;