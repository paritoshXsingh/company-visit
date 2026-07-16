"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BrowserService = void 0;
const playwright_1 = require("playwright");
const constants_1 = require("../utils/constants");
class BrowserService {
    browser = null;
    context = null;
    async launch() {
        if (this.browser && this.context) {
            return;
        }
        this.browser = await playwright_1.chromium.launch({
            headless: constants_1.BROWSER_CONFIG.HEADLESS,
        });
        this.context = await this.browser.newContext({
            viewport: constants_1.BROWSER_CONFIG.VIEWPORT,
            ignoreHTTPSErrors: constants_1.BROWSER_CONFIG.IGNORE_HTTPS_ERRORS,
            userAgent: constants_1.BROWSER_CONFIG.USER_AGENT,
        });
    }
    async newPage() {
        if (!this.context) {
            await this.launch();
        }
        return this.context.newPage();
    }
    async close() {
        try {
            await this.context?.close();
            await this.browser?.close();
        }
        finally {
            this.context = null;
            this.browser = null;
        }
    }
}
exports.BrowserService = BrowserService;
exports.default = BrowserService;
