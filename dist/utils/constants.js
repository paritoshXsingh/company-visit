"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MAX_ADDRESSES = exports.MAX_PHONES = exports.MAX_EMAILS = exports.STATUS_CONFIG = exports.CRAWLER_CONFIG = exports.BATCH_CONFIG = exports.SCRAPER_CONFIG = exports.BROWSER_CONFIG = exports.FALLBACK_PATHS = exports.PAGE_PATTERNS = void 0;
/**
 * Page discovery patterns.
 */
exports.PAGE_PATTERNS = {
    ABOUT: [
        "/about-us",
        "/about",
        "/company",
        "/our-story",
        "/who-we-are",
        "about",
    ],
    CONTACT: [
        "/contact-us",
        "/contact",
        "/reach-us",
        "/get-in-touch",
        "/support",
        "contact",
    ],
    TEAM: [
        "/team",
        "/leadership",
        "/management",
        "/people",
    ],
    LOCATION: [
        "/locations",
        "/location",
        "/office",
        "/offices",
        "/find-us",
    ],
    CAREERS: [
        "/careers",
        "/career",
        "/jobs",
        "/join-us",
    ],
};
/**
 * Fallback paths tried directly when crawler discovery
 * finds too few pages (e.g. JS-rendered nav not in DOM yet).
 */
exports.FALLBACK_PATHS = {
    CONTACT: ["/contact-us", "/contact"],
    ABOUT: ["/about-us", "/about"],
};
exports.BROWSER_CONFIG = {
    HEADLESS: true,
    VIEWPORT: {
        width: 1440,
        height: 900,
    },
    USER_AGENT: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/138.0.0.0 Safari/537.36",
    IGNORE_HTTPS_ERRORS: true,
};
exports.SCRAPER_CONFIG = {
    PAGE_TIMEOUT: 20000,
    WAIT_AFTER_LOAD: 1200,
    WAIT_UNTIL: "domcontentloaded",
    RETRIES: 2,
};
exports.BATCH_CONFIG = {
    CONCURRENCY: 6,
    COMPANY_TIMEOUT_MS: 60000,
    CHECKPOINT_EVERY: 100,
};
exports.CRAWLER_CONFIG = {
    MAX_DISCOVERED_PAGES: 6,
    MIN_PAGES_BEFORE_FALLBACK: 2,
};
exports.STATUS_CONFIG = {
    TOTAL_FIELDS: 5,
    PARTIAL_MIN_FIELDS: 3,
};
exports.MAX_EMAILS = 3;
exports.MAX_PHONES = 4;
exports.MAX_ADDRESSES = 3;
