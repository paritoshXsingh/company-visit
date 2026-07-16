import { PageType } from "../types/page";

/**
 * Page discovery patterns.
 */
export const PAGE_PATTERNS: Record<Exclude<PageType, "HOME" | "OTHER">, readonly string[]> = {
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
export const FALLBACK_PATHS: Record<string, readonly string[]> = {
    CONTACT: ["/contact-us", "/contact"],
    ABOUT: ["/about-us", "/about"],
};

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

export const SCRAPER_CONFIG = {

    PAGE_TIMEOUT: 20000,

    WAIT_AFTER_LOAD: 1200,

    WAIT_UNTIL: "domcontentloaded" as const,

    RETRIES: 2,

} as const;

export const BATCH_CONFIG = {

    CONCURRENCY: 6,

    COMPANY_TIMEOUT_MS: 60000,

    CHECKPOINT_EVERY: 100,

} as const;

export const CRAWLER_CONFIG = {

    MAX_DISCOVERED_PAGES: 6,

    MIN_PAGES_BEFORE_FALLBACK: 2,

} as const;

export const STATUS_CONFIG = {

    TOTAL_FIELDS: 5,

    PARTIAL_MIN_FIELDS: 3,

} as const;

export const MAX_EMAILS = 3;
export const MAX_PHONES = 4;
export const MAX_ADDRESSES = 3;