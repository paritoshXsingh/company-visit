import * as cheerio from "cheerio";

import { PageData } from "../types/page";
import { getFirstPage } from "../utils/extractor.utils";

interface LogoCandidate {
    url: string;
    score: number;
}

class LogoExtractor {

    public extract(
        pages: PageData[]
    ): string | null {

        const homepage = getFirstPage(
            pages,
            "HOME"
        );

        if (!homepage) {
            return null;
        }

        const $ = cheerio.load(homepage.html);

        const candidates: LogoCandidate[] = [];

        /**
         * Open Graph image
         */
        this.addCandidate(
            candidates,
            $('meta[property="og:image"]').attr("content"),
            homepage.url,
            100
        );

        /**
         * Twitter image
         */
        this.addCandidate(
            candidates,
            $('meta[name="twitter:image"]').attr("content"),
            homepage.url,
            95
        );

        /**
         * Apple Touch Icon
         */
        this.addCandidate(
            candidates,
            $('link[rel="apple-touch-icon"]').attr("href"),
            homepage.url,
            90
        );

        /**
         * Standard favicon
         */
        this.addCandidate(
            candidates,
            $('link[rel*="icon"]').attr("href"),
            homepage.url,
            80
        );

        /**
         * Common logo selectors
         */
        const selectors: Array<[string, number]> = [

            ["img.logo", 90],

            ["img[class*=logo]", 88],

            ["img[id*=logo]", 88],

            ["img[alt*=logo i]", 86],

            ["a[class*=logo] img", 85],

            ["header img", 70],

            ["nav img", 65],

        ];

        for (const [selector, score] of selectors) {

            $(selector).each((_, element) => {

                const src = $(element).attr("src");

                this.addCandidate(
                    candidates,
                    src,
                    homepage.url,
                    score
                );

            });

        }

        if (!candidates.length) {
            return null;
        }

        candidates.sort(
            (a, b) => b.score - a.score
        );

        return candidates[0].url;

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

        const normalized =
            this.normalize(
                src,
                baseUrl
            );

        if (!normalized) {
            return;
        }

        const exists =
            candidates.some(
                candidate =>
                    candidate.url === normalized
            );

        if (exists) {
            return;
        }

        candidates.push({

            url: normalized,

            score,

        });

    }

    private normalize(
        logo: string,
        baseUrl: string
    ): string | null {

        try {

            return new URL(
                logo,
                baseUrl
            ).toString();

        } catch {

            return null;

        }

    }

}

export default new LogoExtractor();