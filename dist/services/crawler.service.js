"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const url_1 = require("../utils/url");
const constants_1 = require("../utils/constants");
class CrawlerService {
    async discoverPages(page, homepage) {
        const homepageDomain = (0, url_1.extractDomain)(homepage);
        const bestPages = new Map();
        bestPages.set("HOME", {
            url: homepage,
            type: "HOME",
            score: 100,
        });
        let anchors = [];
        try {
            anchors = await page.$$eval("a", links => links.map(link => ({
                href: link.href,
                text: (link.textContent ?? "").trim(),
            })));
        }
        catch {
            anchors = [];
        }
        for (const anchor of anchors) {
            if (!anchor.href) {
                continue;
            }
            try {
                const url = new URL(anchor.href);
                if ((0, url_1.extractDomain)(url.toString()) !== homepageDomain) {
                    continue;
                }
                const candidate = this.classify(`${anchor.text} ${url.pathname}`, url.toString());
                if (!candidate) {
                    continue;
                }
                const existing = bestPages.get(candidate.type);
                if (!existing || candidate.score > existing.score) {
                    bestPages.set(candidate.type, candidate);
                }
            }
            catch {
                continue;
            }
        }
        const gt = constants_1.CRAWLER_CONFIG.MIN_PAGES_BEFORE_FALLBACK;
        const discoveredSoFar = bestPages.size - 1;
        if (discoveredSoFar < gt) {
            for (const [type, paths] of Object.entries(constants_1.FALLBACK_PATHS)) {
                if (bestPages.has(type)) {
                    continue;
                }
                const guessedUrl = `${homepage.replace(/\/$/, "")}${paths[0]}`;
                bestPages.set(type, {
                    url: guessedUrl,
                    type: type,
                    score: 1,
                });
            }
        }
        return [...bestPages.values()].slice(0, constants_1.CRAWLER_CONFIG.MAX_DISCOVERED_PAGES);
    }
    classify(text, url) {
        const value = text.toLowerCase();
        let winner = "OTHER";
        let highestScore = 0;
        for (const [type, patterns] of Object.entries(constants_1.PAGE_PATTERNS)) {
            for (const pattern of patterns) {
                const keyword = pattern.toLowerCase();
                if (!value.includes(keyword)) {
                    continue;
                }
                const score = keyword.length;
                if (score > highestScore) {
                    highestScore = score;
                    winner = type;
                }
            }
        }
        if (winner === "OTHER") {
            return null;
        }
        return { url, type: winner, score: highestScore };
    }
}
exports.default = new CrawlerService();
