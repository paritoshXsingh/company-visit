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
    STRUCTURE_WORDS = [
        "road", "street", "st.", "sector", "nagar", "colony",
        "avenue", "lane", "block", "floor", "building", "tower",
        "plot", "phase", "marg", "chowk", "society", "complex",
        "industrial area", "estate",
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
    /**
     * Contact-form field labels and site-wide footer/legal text
     * frequently contain the word "address" or "office" too
     * (e.g. "Email Address", "Registered Office" link in a footer
     * nav list) without actually being an address themselves.
     */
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
    score(text) {
        const value = text.toLowerCase();
        let score = 0;
        for (const keyword in this.PRIORITY) {
            if (value.includes(keyword)) {
                score = Math.max(score, this.PRIORITY[keyword]);
            }
        }
        if (this.INDIA_PIN_REGEX.test(value)) {
            score += 60;
        }
        if (this.INDIA_STATES.some(state => value.includes(state))) {
            score += 40;
        }
        if (this.STRUCTURE_WORDS.some(word => value.includes(word))) {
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
        const hasKeyword = Object.keys(this.PRIORITY).some(keyword => value.includes(keyword));
        if (!hasKeyword) {
            return false;
        }
        const hasStructure = this.STRUCTURE_WORDS.some(word => value.includes(word)) ||
            this.INDIA_PIN_REGEX.test(value);
        return hasStructure;
    }
}
exports.default = new AddressExtractor();
