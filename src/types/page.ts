export type PageType =
    | "HOME"
    | "ABOUT"
    | "CONTACT"
    | "TEAM"
    | "LOCATION"
    | "CAREERS"
    | "OTHER";

export interface CrawlTarget {
    url: string;
    type: PageType;
    score: number;
}

export interface PageData {
    url: string;
    type: PageType;

    title: string;

    html: string;

    /**
     * Visible text rendered on the page.
     * Used by most extractors.
     */
    text: string;
}