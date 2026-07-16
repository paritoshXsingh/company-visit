import * as cheerio from "cheerio";

import { PageData } from "../types/page";
import { getFirstPage } from "../utils/extractor.utils";

interface LogoCandidate {
    url: string;
    score: number;
}

class LogoExtractor {

    private readonly NEGATIVE_KEYWORDS = [
        "hero",
        "banner",
        "slider",
        "carousel",
        "background",
        "cover",
    ];

    public extract(
        pages: PageData[]
    ): string | null {

        const homepage = getFirstPage(pages, "HOME");

        if (!homepage) {
            return null;
        }

        const $ = cheerio.load(homepage.html);

        const candidates: LogoCandidate[] = [];

        /**
         * Actual logo elements in header/nav — highest confidence.
         */
        const selectors: Array<[string, number]> = [

            ["header img.logo", 100],
            ["nav img.logo", 100],
            ["a[class*=logo] img", 98],
            ["img[class*=logo]", 95],
            ["img[id*=logo]", 95],
            ["img[alt*=logo i]", 93],
            ["header img[src*=logo i]", 90],
            ["nav img[src*=logo i]", 90],
            ["header img", 60],
            ["nav img", 55],

        ];

        for (const [selector, score] of selectors) {

            $(selector).each((_, element) => {

                const src = $(element).attr("src");

                this.addCandidate(candidates, src, homepage.url, score);

            });

        }

        /**
         * Favicon / apple-touch-icon — reliable, small, brand-specific.
         */
        this.addCandidate(
            candidates,
            $('link[rel="apple-touch-icon"]').attr("href"),
            homepage.url,
            85
        );

        this.addCandidate(
            candidates,
            $('link[rel*="icon"]').attr("href"),
            homepage.url,
            80
        );

        /**
         * OG / Twitter image — last resort only. These are almost
         * always the marketing hero/banner image, not the logo.
         */
        this.addCandidate(
            candidates,
            $('meta[property="og:image"]').attr("content"),
            homepage.url,
            20
        );

        this.addCandidate(
            candidates,
            $('meta[name="twitter:image"]').attr("content"),
            homepage.url,
            15
        );

        const filtered = candidates.filter(
            candidate => !this.isNegative(candidate.url)
        );

        const pool = filtered.length ? filtered : candidates;

        if (!pool.length) {
            return null;
        }

        pool.sort((a, b) => b.score - a.score);

        return pool[0].url;

    }

    private isNegative(url: string): boolean {

        const lower = url.toLowerCase();

        return this.NEGATIVE_KEYWORDS.some(
            keyword => lower.includes(keyword)
        );

    }

    private addCandidate(
        candidates: LogoCandidate[],
        src: string | undefined,
        baseUrl: string,
        score: number
    ): void {

        if (!src) {
            return;
        }

        const normalized = this.normalize(src, baseUrl);

        if (!normalized) {
            return;
        }

        const exists = candidates.some(
            candidate => candidate.url === normalized
        );

        if (exists) {
            return;
        }

        candidates.push({ url: normalized, score });

    }

    private normalize(
        logo: string,
        baseUrl: string
    ): string | null {

        const trimmed = logo.trim();

        // Reject inline base64 data URIs — they can be tens of
        // thousands of characters, blow past Excel's 32,767-char
        // cell limit, and aren't useful as a "link" in a spreadsheet
        // anyway (nothing to click through to).
        if (trimmed.toLowerCase().startsWith("data:")) {
            return null;
        }

        try {

            const url = new URL(trimmed, baseUrl).toString();

            // Safety ceiling — a real logo URL should never
            // realistically be this long; anything longer is
            // almost certainly malformed or an encoded value
            // that slipped past the data: check above.
            if (url.length > 2000) {
                return null;
            }

            return url;

        } catch {

            return null;

        }

    }

}

export default new LogoExtractor();