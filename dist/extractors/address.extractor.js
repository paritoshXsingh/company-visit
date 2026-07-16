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
const constants_1 = require("../utils/constants");
class AddressExtractor {
    PRIORITY = {
        "registered office": 100,
        "corporate office": 95,
        "head office": 90,
        headquarters: 85,
        "registered address": 80,
        office: 60,
        address: 50,
        location: 40,
    };
    /**
     * Words that essentially never appear as part of an unrelated
     * compound adjective — safe to match on their own.
     */
    SAFE_STRUCTURE_WORDS = [
        "road", "street", "nagar", "colony",
        "avenue", "lane", "marg", "chowk", "building", "tower",
        "industrial area", "estate",
    ];
    /**
     * Words that frequently show up in unrelated business jargon as
     * hyphenated compounds ("sector-specific", "phase-wise",
     * "floor-to-ceiling", "complex integration") — only trust these
     * when there's an actual number next to them, the way they'd
     * appear in a real address ("Sector 62", "Floor 5", "Plot 23").
     */
    NUMBER_ADJACENT_WORDS = [
        "sector", "block", "floor", "phase", "society", "complex", "plot",
    ];
    INDIA_STATES = [
        "delhi", "mumbai", "maharashtra", "karnataka", "bangalore",
        "bengaluru", "tamil nadu", "chennai", "gujarat", "ahmedabad",
        "telangana", "hyderabad", "west bengal", "kolkata", "haryana",
        "gurgaon", "gurugram", "punjab", "rajasthan", "uttar pradesh",
        "noida", "pune", "kerala", "india",
    ];
    INDIA_PIN_REGEX = /\b\d{6}\b/;
    EMAIL_REGEX = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
    BLACKLIST = [
        "full name",
        "email address",
        "phone number",
        "select service",
        "send message",
        "attach file",
        "subject (optional)",
        "no spam",
        "quick links",
        "all rights reserved",
        "copyright policy",
        "privacy policy",
        "terms & conditions",
        "terms and conditions",
        "sitemap",
        "accessibility statement",
        "hyperlink policy",
    ];
    DISCLAIMER_PATTERNS = [
        /\bany other\b/i,
        /\bare not\b/i,
        /\bis not\b/i,
        /\bplease note\b/i,
        /\bsubject to\b/i,
        /\bin the event\b/i,
        /\bnot owned or operated\b/i,
        /\bnot responsible for\b/i,
        /\ball content\b/i,
        /\bwe reserve the right\b/i,
        /\bby using this\b/i,
        /\bapart from these\b/i,
    ];
    containsWord(value, word) {
        const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        return new RegExp(`\\b${escaped}\\b`, "i").test(value);
    }
    /**
     * True only if the word is adjacent to a real number, the way
     * it appears in an actual address: "Sector 62", "Sector-62",
     * "Plot No. 23", "5th Floor". Rejects bare business-jargon use
     * like "sector-specific" (word followed by a letter, not digit).
     */
    hasNumberAdjacentMatch(value, word) {
        const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const wordThenNumber = new RegExp(`\\b${escaped}\\b[\\s-]*(no\\.?\\s*)?\\d+`, "i");
        const numberThenWord = new RegExp(`\\d+(st|nd|rd|th)?[\\s-]*\\b${escaped}\\b`, "i");
        return wordThenNumber.test(value) || numberThenWord.test(value);
    }
    extract(pages) {
        const orderedPages = (0, extractor_utils_1.getPagesByPriority)(pages, ["CONTACT", "LOCATION", "ABOUT", "HOME"]);
        const candidates = [];
        for (const page of orderedPages) {
            candidates.push(...this.extractFromHtml(page.html));
            candidates.push(...this.extractFromText(page.text));
        }
        if (!candidates.length) {
            return [];
        }
        const ranked = (0, extractor_utils_1.topN)(candidates, candidate => candidate.address, constants_1.MAX_ADDRESSES);
        return ranked.map(candidate => candidate.address);
    }
    extractFromHtml(html) {
        const $ = cheerio.load(html);
        const addresses = [];
        $("address").each((_, element) => {
            const text = (0, extractor_utils_1.cleanParagraph)($(element).text());
            if (!this.isValid(text)) {
                return;
            }
            addresses.push({ address: text, score: this.score(text) });
        });
        return addresses;
    }
    extractFromText(text) {
        const candidates = [];
        const paragraphs = text.split(/\n{2,}/).map(extractor_utils_1.cleanParagraph);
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
    hasStructuralEvidence(value) {
        if (this.SAFE_STRUCTURE_WORDS.some(word => this.containsWord(value, word))) {
            return true;
        }
        if (this.NUMBER_ADJACENT_WORDS.some(word => this.hasNumberAdjacentMatch(value, word))) {
            return true;
        }
        return this.INDIA_PIN_REGEX.test(value);
    }
    score(text) {
        const value = text.toLowerCase();
        let score = 0;
        for (const keyword in this.PRIORITY) {
            if (this.containsWord(value, keyword)) {
                score = Math.max(score, this.PRIORITY[keyword]);
            }
        }
        if (this.INDIA_PIN_REGEX.test(value)) {
            score += 60;
        }
        if (this.INDIA_STATES.some(state => this.containsWord(value, state))) {
            score += 40;
        }
        if (this.hasStructuralEvidence(value)) {
            score += 20;
        }
        return score;
    }
    isValid(text) {
        if (text.length < 20 || text.length > 400) {
            return false;
        }
        if (!/\d/.test(text)) {
            return false;
        }
        const value = text.toLowerCase();
        if (this.BLACKLIST.some(bad => value.includes(bad))) {
            return false;
        }
        if (this.EMAIL_REGEX.test(text)) {
            return false;
        }
        if (this.DISCLAIMER_PATTERNS.some(pattern => pattern.test(text))) {
            return false;
        }
        // A 6-digit India PIN code is strong, specific evidence on
        // its own — real addresses have them, disclaimers/jargon/
        // form labels don't. Don't also require a keyword in that case.
        if (this.INDIA_PIN_REGEX.test(value)) {
            return true;
        }
        // Without a PIN code, fall back to the stricter combination:
        // must mention an office/address/location keyword AND show
        // real structural evidence (street name, or a risky word like
        // "sector"/"floor" adjacent to an actual number).
        const hasKeyword = Object.keys(this.PRIORITY).some(keyword => this.containsWord(value, keyword));
        if (!hasKeyword) {
            return false;
        }
        return this.hasStructuralEvidence(value);
    }
}
exports.default = new AddressExtractor();
