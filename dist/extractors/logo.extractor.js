"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const cheerio = __importStar(require("cheerio"));
const extractor_utils_1 = require("../utils/extractor.utils");
class LogoExtractor {
    NEGATIVE_KEYWORDS = [
        "hero",
        "banner",
        "slider",
        "carousel",
        "background",
        "cover",
    ];
    extract(pages) {
        const homepage = (0, extractor_utils_1.getFirstPage)(pages, "HOME");
        if (!homepage) {
            return null;
        }
        const $ = cheerio.load(homepage.html);
        const candidates = [];
        /**
         * Actual logo elements in header/nav — highest confidence.
         */
        const selectors = [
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
        this.addCandidate(candidates, $('link[rel="apple-touch-icon"]').attr("href"), homepage.url, 85);
        this.addCandidate(candidates, $('link[rel*="icon"]').attr("href"), homepage.url, 80);
        /**
         * OG / Twitter image — last resort only. These are almost
         * always the marketing hero/banner image, not the logo.
         */
        this.addCandidate(candidates, $('meta[property="og:image"]').attr("content"), homepage.url, 20);
        this.addCandidate(candidates, $('meta[name="twitter:image"]').attr("content"), homepage.url, 15);
        const filtered = candidates.filter(candidate => !this.isNegative(candidate.url));
        const pool = filtered.length ? filtered : candidates;
        if (!pool.length) {
            return null;
        }
        pool.sort((a, b) => b.score - a.score);
        return pool[0].url;
    }
    isNegative(url) {
        const lower = url.toLowerCase();
        return this.NEGATIVE_KEYWORDS.some(keyword => lower.includes(keyword));
    }
    addCandidate(candidates, src, baseUrl, score) {
        if (!src) {
            return;
        }
        const normalized = this.normalize(src, baseUrl);
        if (!normalized) {
            return;
        }
        const exists = candidates.some(candidate => candidate.url === normalized);
        if (exists) {
            return;
        }
        candidates.push({ url: normalized, score });
    }
    normalize(logo, baseUrl) {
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
        }
        catch {
            return null;
        }
    }
}
exports.default = new LogoExtractor();
