import * as cheerio from "cheerio";

import { PageData } from "../types/page";

import {
    cleanParagraph,
    getPagesByPriority,
    unique,
} from "../utils/extractor.utils";

interface AddressCandidate {
    address: string;
    score: number;
}

class AddressExtractor {

    private readonly PRIORITY: Record<string, number> = {
        "registered office": 100,
        "corporate office": 95,
        "head office": 90,
        headquarters: 85,
        "registered address": 80,
        office: 60,
        address: 50,
        location: 40,
    };

    public extract(
        pages: PageData[]
    ): string | null {

        const orderedPages = getPagesByPriority(
            pages,
            [
                "CONTACT",
                "LOCATION",
                "ABOUT",
                "HOME",
            ]
        );

        const candidates: AddressCandidate[] = [];

        for (const page of orderedPages) {

            candidates.push(
                ...this.extractFromHtml(page.html)
            );

            candidates.push(
                ...this.extractFromText(page.text)
            );

        }

        if (!candidates.length) {
            return null;
        }

        const deduplicated = unique(
            candidates.map(candidate => candidate.address)
        ).map(address => {

            const candidate =
                candidates.find(c => c.address === address)!;

            return candidate;

        });

        deduplicated.sort(
            (a, b) => b.score - a.score
        );

        return deduplicated[0].address;

    }

    /**
     * Extract addresses from <address> tags.
     */
    private extractFromHtml(
        html: string
    ): AddressCandidate[] {

        const $ = cheerio.load(html);

        const addresses: AddressCandidate[] = [];

        $("address").each((_, element) => {

            const text = cleanParagraph(
                $(element).text()
            );

            if (!this.isValid(text)) {
                return;
            }

            addresses.push({

                address: text,

                score: this.score(text),

            });

        });

        return addresses;

    }

    /**
     * Extract addresses from text.
     */
    private extractFromText(
        text: string
    ): AddressCandidate[] {

        const candidates: AddressCandidate[] = [];

        const paragraphs = text
            .split(/\n{2,}/)
            .map(cleanParagraph);

        for (const paragraph of paragraphs) {

            if (!this.isValid(paragraph)) {
                continue;
            }

            candidates.push({

                address: paragraph,

                score: this.score(paragraph),

            });

        }

        return candidates;

    }

    /**
     * Score address.
     */
    private score(
        text: string
    ): number {

        const value = text.toLowerCase();

        let score = 0;

        for (const keyword in this.PRIORITY) {

            if (value.includes(keyword)) {

                score = Math.max(
                    score,
                    this.PRIORITY[keyword]
                );

            }

        }

        return score;

    }

    /**
     * Basic validation.
     */
    private isValid(
        text: string
    ): boolean {

        if (
            text.length < 20 ||
            text.length > 400
        ) {
            return false;
        }

        if (!/\d/.test(text)) {
            return false;
        }

        const value = text.toLowerCase();

        return Object.keys(this.PRIORITY)
            .some(keyword =>
                value.includes(keyword)
            );

    }

}

export default new AddressExtractor();