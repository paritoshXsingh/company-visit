import * as cheerio from "cheerio";

import { PageData } from "../types/page";

import {
    cleanParagraph,
    getPagesByPriority,
    topN,
} from "../utils/extractor.utils";

import { MAX_ADDRESSES } from "../utils/constants";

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

    /**
     * Words that essentially never appear as part of an unrelated
     * compound adjective — safe to match on their own.
     */
    private readonly SAFE_STRUCTURE_WORDS = [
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
    private readonly NUMBER_ADJACENT_WORDS = [
        "sector", "block", "floor", "phase", "society", "complex", "plot",
    ];

    private readonly INDIA_STATES = [
        "delhi", "mumbai", "maharashtra", "karnataka", "bangalore",
        "bengaluru", "tamil nadu", "chennai", "gujarat", "ahmedabad",
        "telangana", "hyderabad", "west bengal", "kolkata", "haryana",
        "gurgaon", "gurugram", "punjab", "rajasthan", "uttar pradesh",
        "noida", "pune", "kerala", "india",
    ];

    private readonly INDIA_PIN_REGEX = /\b\d{6}\b/;

    private readonly EMAIL_REGEX = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;

    private readonly BLACKLIST = [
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

    private readonly DISCLAIMER_PATTERNS = [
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

    private containsWord(value: string, word: string): boolean {

        const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

        return new RegExp(`\\b${escaped}\\b`, "i").test(value);

    }

    /**
     * True only if the word is adjacent to a real number, the way
     * it appears in an actual address: "Sector 62", "Sector-62",
     * "Plot No. 23", "5th Floor". Rejects bare business-jargon use
     * like "sector-specific" (word followed by a letter, not digit).
     */
    private hasNumberAdjacentMatch(value: string, word: string): boolean {

        const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

        const wordThenNumber = new RegExp(
            `\\b${escaped}\\b[\\s-]*(no\\.?\\s*)?\\d+`, "i"
        );

        const numberThenWord = new RegExp(
            `\\d+(st|nd|rd|th)?[\\s-]*\\b${escaped}\\b`, "i"
        );

        return wordThenNumber.test(value) || numberThenWord.test(value);

    }

    public extract(pages: PageData[]): string[] {

        const orderedPages = getPagesByPriority(
            pages,
            ["CONTACT", "LOCATION", "ABOUT", "HOME"]
        );

        const candidates: AddressCandidate[] = [];

        for (const page of orderedPages) {
            candidates.push(...this.extractFromHtml(page.html));
            candidates.push(...this.extractFromText(page.text));
        }

        if (!candidates.length) {
            return [];
        }

        const ranked = topN(
            candidates,
            candidate => candidate.address,
            MAX_ADDRESSES
        );

        return ranked.map(candidate => candidate.address);

    }

    private extractFromHtml(html: string): AddressCandidate[] {

        const $ = cheerio.load(html);

        const addresses: AddressCandidate[] = [];

        $("address").each((_, element) => {

            const text = cleanParagraph($(element).text());

            if (!this.isValid(text)) {
                return;
            }

            addresses.push({ address: text, score: this.score(text) });

        });

        return addresses;

    }

    private extractFromText(text: string): AddressCandidate[] {

        const candidates: AddressCandidate[] = [];

        const paragraphs = text.split(/\n{2,}/).map(cleanParagraph);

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

    private hasStructuralEvidence(value: string): boolean {

        if (this.SAFE_STRUCTURE_WORDS.some(word => this.containsWord(value, word))) {
            return true;
        }

        if (this.NUMBER_ADJACENT_WORDS.some(word => this.hasNumberAdjacentMatch(value, word))) {
            return true;
        }

        return this.INDIA_PIN_REGEX.test(value);

    }

    private score(text: string): number {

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

    private isValid(text: string): boolean {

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
        const hasKeyword = Object.keys(this.PRIORITY).some(
            keyword => this.containsWord(value, keyword)
        );

        if (!hasKeyword) {
            return false;
        }

        return this.hasStructuralEvidence(value);

    }

}

export default new AddressExtractor();