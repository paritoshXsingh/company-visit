import { Page } from "playwright";

import { CrawlTarget, PageType } from "../types/page";
import { extractDomain } from "../utils/url";
import {
    CRAWLER_CONFIG,
    FALLBACK_PATHS,
    PAGE_PATTERNS,
} from "../utils/constants";

class CrawlerService {

    public async discoverPages(
        page: Page,
        homepage: string
    ): Promise<CrawlTarget[]> {

        const homepageDomain = extractDomain(homepage);

        const bestPages = new Map<PageType, CrawlTarget>();

        bestPages.set("HOME", {
            url: homepage,
            type: "HOME",
            score: 100,
        });

        let anchors: Array<{ href: string; text: string }> = [];

        try {

            anchors = await page.$$eval("a", links =>
                links.map(link => ({
                    href: (link as HTMLAnchorElement).href,
                    text: (link.textContent ?? "").trim(),
                }))
            );

        } catch {
            anchors = [];
        }

        for (const anchor of anchors) {

            if (!anchor.href) {
                continue;
            }

            try {

                const url = new URL(anchor.href);

                if (extractDomain(url.toString()) !== homepageDomain) {
                    continue;
                }

                const candidate = this.classify(
                    `${anchor.text} ${url.pathname}`,
                    url.toString()
                );

                if (!candidate) {
                    continue;
                }

                const existing = bestPages.get(candidate.type);

                if (!existing || candidate.score > existing.score) {
                    bestPages.set(candidate.type, candidate);
                }

            } catch {
                continue;
            }

        }

        const gt = CRAWLER_CONFIG.MIN_PAGES_BEFORE_FALLBACK;
        const discoveredSoFar = bestPages.size - 1;

        if (discoveredSoFar < gt) {

            for (const [type, paths] of Object.entries(FALLBACK_PATHS)) {

                if (bestPages.has(type as PageType)) {
                    continue;
                }

                const guessedUrl = `${homepage.replace(/\/$/, "")}${paths[0]}`;

                bestPages.set(type as PageType, {
                    url: guessedUrl,
                    type: type as PageType,
                    score: 1,
                });

            }

        }

        return [...bestPages.values()].slice(
            0,
            CRAWLER_CONFIG.MAX_DISCOVERED_PAGES
        );

    }

    private classify(text: string, url: string): CrawlTarget | null {

        const value = text.toLowerCase();

        let winner: PageType = "OTHER";

        let highestScore = 0;

        for (const [type, patterns] of Object.entries(PAGE_PATTERNS)) {

            for (const pattern of patterns) {

                const keyword = pattern.toLowerCase();

                if (!value.includes(keyword)) {
                    continue;
                }

                const score = keyword.length;

                if (score > highestScore) {
                    highestScore = score;
                    winner = type as PageType;
                }

            }

        }

        if (winner === "OTHER") {
            return null;
        }

        return { url, type: winner, score: highestScore };

    }

}

export default new CrawlerService();