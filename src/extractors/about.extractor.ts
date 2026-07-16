import { PageData } from "../types/page";
import {
    getPagesByPriority,
    looksLikeNavigationGarbage,
    normalizeWhitespace,
} from "../utils/extractor.utils";

class AboutExtractor {

    private readonly MIN_LENGTH = 80;

    private readonly MAX_LENGTH = 1200;

    private readonly BLACKLIST = [
        "cookie",
        "privacy",
        "terms",
        "copyright",
        "all rights reserved",
        "login",
        "sign in",
        "home",
        "contact",
        "careers",
        "menu",
        "skip to content",
        "payment methods",
    ];

    public extract(pages: PageData[]): string | null {

        const orderedPages = getPagesByPriority(
            pages,
            ["ABOUT", "HOME", "TEAM", "CAREERS"]
        );

        for (const page of orderedPages) {

            const paragraphs = page.text
                .split(/\n{2,}/)
                .map(normalizeWhitespace);

            for (const paragraph of paragraphs) {

                if (
                    paragraph.length < this.MIN_LENGTH ||
                    paragraph.length > this.MAX_LENGTH
                ) {
                    continue;
                }

                if (looksLikeNavigationGarbage(paragraph)) {
                    continue;
                }

                const lower = paragraph.toLowerCase();

                const blocked = this.BLACKLIST.some(
                    word => lower.includes(word)
                );

                if (blocked) {
                    continue;
                }

                return paragraph;

            }

        }

        return null;

    }

}

export default new AboutExtractor();