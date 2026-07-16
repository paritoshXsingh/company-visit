import { PageData } from "../types/page";

import {
    getPagesByPriority,
    normalizeWhitespace,
    topN,
} from "../utils/extractor.utils";

import { MAX_PHONES } from "../utils/constants";

interface PhoneCandidate {
    phone: string;
    score: number;
}

class PhoneExtractor {

    private readonly PHONE_REGEX =
        /(?:\+\d{1,3}[\s-]?)?(?:\(?\d{2,5}\)?[\s-]?)?\d[\d\s()-]{7,}\d/g;

    private readonly PRIORITY: Record<string, number> = {

        "main office": 100,
        "corporate office": 95,
        "head office": 90,
        "telephone": 85,
        "phone": 80,
        "tel": 75,
        "contact": 70,
        "mobile": 50,
        "whatsapp": 40,

    };

    private readonly IGNORE = ["fax"];

    /**
     * A bare "YYYY-YYYY" range (e.g. from a company history/
     * timeline section) — looks like a phone number to the
     * digit-based regex above but never is one.
     */
    private readonly YEAR_RANGE_REGEX =
        /^(19|20)\d{2}\s*-\s*(19|20)\d{2}$/;

    /**
     * Full calendar dates — "15-07-2017", "2017-07-15",
     * "15/07/2017" — picked up from "Last updated:" or blog/news
     * post timestamps. These match the phone regex's digit-and-
     * separator pattern despite clearly being dates, not numbers
     * anyone would call.
     */
    private readonly DATE_PATTERNS = [
        /^\d{1,2}[\/-]\d{1,2}[\/-](19|20)\d{2}$/, // dd-mm-yyyy / dd/mm/yyyy
        /^(19|20)\d{2}[\/-]\d{1,2}[\/-]\d{1,2}$/, // yyyy-mm-dd / yyyy/mm/dd
    ];

    public extract(pages: PageData[]): string[] {

        const orderedPages = getPagesByPriority(
            pages,
            ["CONTACT", "LOCATION", "HOME", "ABOUT", "TEAM"]
        );

        const candidates: PhoneCandidate[] = [];

        for (const page of orderedPages) {

            const lines = page.text.split("\n");

            for (const line of lines) {

                const matches = line.match(this.PHONE_REGEX);

                if (!matches) {
                    continue;
                }

                const lower = line.toLowerCase();

                if (this.IGNORE.some(keyword => lower.includes(keyword))) {
                    continue;
                }

                for (const match of matches) {

                    const phone = this.normalizePhone(match);

                    if (!phone) {
                        continue;
                    }

                    candidates.push({ phone, score: this.score(lower) });

                }

            }

        }

        const ranked = topN(
            candidates,
            candidate => candidate.phone,
            MAX_PHONES
        );

        return ranked.map(candidate => candidate.phone);

    }

    private score(text: string): number {

        let score = 0;

        for (const keyword in this.PRIORITY) {
            if (text.includes(keyword)) {
                score = Math.max(score, this.PRIORITY[keyword]);
            }
        }

        return score;

    }

    private normalizePhone(phone: string): string {

        let value = normalizeWhitespace(phone);

        value = value.replace(/[^+\d\s()-]/g, "");

        value = value.replace(/\s+/g, " ").trim();

        if (this.YEAR_RANGE_REGEX.test(value)) {
            return "";
        }

        if (this.DATE_PATTERNS.some(pattern => pattern.test(value))) {
            return "";
        }

        const digits = value.replace(/\D/g, "");

        if (digits.length < 8 || digits.length > 15) {
            return "";
        }

        return value;

    }

}

export default new PhoneExtractor();