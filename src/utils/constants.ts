import { PageType } from "../types/page";

/**
 * Page discovery patterns.
 */
export const PAGE_PATTERNS: Record<
    Exclude<PageType, "HOME" | "OTHER">,
    readonly string[]
> = {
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
 * Browser configuration.
 */
export const BROWSER_CONFIG = {

    HEADLESS: true,

    VIEWPORT: {
        width: 1440,
        height: 900,
    },

    USER_AGENT:
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/138.0.0.0 Safari/537.36",

    IGNORE_HTTPS_ERRORS: true,

} as const;

/**
 * Scraping configuration.
 */
export const SCRAPER_CONFIG = {

    PAGE_TIMEOUT: 20000,

    WAIT_AFTER_LOAD: 1500,

    WAIT_UNTIL: "domcontentloaded" as const,

    RETRIES: 2,

} as const;

/**
 * Batch processing.
 */
export const BATCH_CONFIG = {

    CONCURRENCY: 5,

} as const;

/**
 * Crawling.
 */
export const CRAWLER_CONFIG = {

    MAX_DISCOVERED_PAGES: 6,

} as const;