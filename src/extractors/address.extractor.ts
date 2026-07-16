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

    private readonly STRUCTURE_WORDS = [
        "road", "street", "st.", "sector", "nagar", "colony",
        "avenue", "lane", "block", "floor", "building", "tower",
        "plot", "phase", "marg", "chowk", "society", "complex",
        "industrial area", "estate",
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

    /**
     * Contact-form field labels and site-wide footer/legal text
     * frequently contain the word "address" or "office" too
     * (e.g. "Email Address", "Registered Office" link in a footer
     * nav list) without actually being an address themselves.
     */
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

    private score(text: string): number {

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

        const hasKeyword = Object.keys(this.PRIORITY).some(
            keyword => value.includes(keyword)
        );

        if (!hasKeyword) {
            return false;
        }

        const hasStructure =
            this.STRUCTURE_WORDS.some(word => value.includes(word)) ||
            this.INDIA_PIN_REGEX.test(value);

        return hasStructure;

    }

}

export default new AddressExtractor();