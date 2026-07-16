import * as cheerio from "cheerio";

import { PageData } from "../types/page";

interface SocialCandidate {
    platform: string;
    url: string;
    priority: number;
}

class SocialExtractor {

    private readonly PLATFORM_PATTERNS: Array<{
        platform: string;
        pattern: RegExp;
        priority: number;
    }> = [
        { platform: "LinkedIn", pattern: /linkedin\.com/i, priority: 100 },
        { platform: "Facebook", pattern: /facebook\.com/i, priority: 80 },
        { platform: "Twitter/X", pattern: /(twitter\.com|x\.com)/i, priority: 70 },
        { platform: "Instagram", pattern: /instagram\.com/i, priority: 60 },
    ];

    /**
     * "Share this page" buttons and the platform's own generic
     * account pages (signup/login) — never the company's own page.
     */
    private readonly REJECT_PATTERNS = [
        /sharer/i,
        /share-offsite/i,
        /intent\/tweet/i,
        /share\.php/i,
        /\/sharing\//i,
        /\/share\//i,
        /api\.whatsapp\.com\/send/i,
        /linkedin\.com\/signup/i,
        /linkedin\.com\/uas\/login/i,
        /linkedin\.com\/login/i,
        /facebook\.com\/login/i,
        /facebook\.com\/sharer/i,
        /twitter\.com\/(intent|login|signup)/i,
        /x\.com\/(intent|login|signup)/i,
        /instagram\.com\/accounts\/(login|signup)/i,
    ];

    /**
     * A LinkedIn company page is far more useful than a personal
     * profile picked up from an "about the founder" blurb — prefer
     * it when both are present on the same site.
     */
    private readonly LINKEDIN_COMPANY_BONUS = 10;

    public extract(pages: PageData[]): string | null {

        const candidates: SocialCandidate[] = [];

        for (const page of pages) {

            let $: cheerio.CheerioAPI;

            try {
                $ = cheerio.load(page.html);
            } catch {
                continue;
            }

            $("a[href]").each((_, element) => {

                const href = $(element).attr("href");

                if (!href) {
                    return;
                }

                if (this.REJECT_PATTERNS.some(pattern => pattern.test(href))) {
                    return;
                }

                for (const { platform, pattern, priority } of this.PLATFORM_PATTERNS) {

                    if (!pattern.test(href)) {
                        continue;
                    }

                    let score = priority;

                    if (platform === "LinkedIn" && /linkedin\.com\/company\//i.test(href)) {
                        score += this.LINKEDIN_COMPANY_BONUS;
                    }

                    candidates.push({ platform, url: href, priority: score });

                    break;

                }

            });

        }

        if (!candidates.length) {
            return null;
        }

        candidates.sort((a, b) => b.priority - a.priority);

        return candidates[0].url;

    }

}

export default new SocialExtractor();