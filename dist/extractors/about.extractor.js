"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const extractor_utils_1 = require("../utils/extractor.utils");
class AboutExtractor {
    MIN_LENGTH = 80;
    MAX_LENGTH = 1200;
    BLACKLIST = [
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
    extract(pages) {
        const orderedPages = (0, extractor_utils_1.getPagesByPriority)(pages, ["ABOUT", "HOME", "TEAM", "CAREERS"]);
        for (const page of orderedPages) {
            const paragraphs = page.text
                .split(/\n{2,}/)
                .map(extractor_utils_1.normalizeWhitespace);
            for (const paragraph of paragraphs) {
                if (paragraph.length < this.MIN_LENGTH ||
                    paragraph.length > this.MAX_LENGTH) {
                    continue;
                }
                if ((0, extractor_utils_1.looksLikeNavigationGarbage)(paragraph)) {
                    continue;
                }
                const lower = paragraph.toLowerCase();
                const blocked = this.BLACKLIST.some(word => lower.includes(word));
                if (blocked) {
                    continue;
                }
                return paragraph;
            }
        }
        return null;
    }
}
exports.default = new AboutExtractor();
