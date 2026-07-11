import { PageData } from "../types/page";

import {
    getPagesByPriority,
    normalizeWhitespace,
    unique,
} from "../utils/extractor.utils";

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

    private readonly IGNORE = [

        "fax",

    ];

    public extract(
        pages: PageData[]
    ): string | null {

        const orderedPages =
            getPagesByPriority(
                pages,
                [
                    "CONTACT",
                    "LOCATION",
                    "HOME",
                    "ABOUT",
                    "TEAM",
                ]
            );

        const candidates: PhoneCandidate[] = [];

        for (const page of orderedPages) {

            const lines = page.text.split("\n");

            for (const line of lines) {

                const matches =
                    line.match(this.PHONE_REGEX);

                if (!matches) {
                    continue;
                }

                const lower =
                    line.toLowerCase();

                /**
                 * Ignore fax numbers.
                 */
                if (
                    this.IGNORE.some(keyword =>
                        lower.includes(keyword)
                    )
                ) {
                    continue;
                }

                for (const match of matches) {

                    const phone =
                        this.normalizePhone(match);

                    if (!phone) {
                        continue;
                    }

                    candidates.push({

                        phone,

                        score: this.score(lower),

                    });

                }

            }

        }

        if (!candidates.length) {
            return null;
        }

        const uniquePhones =
            unique(
                candidates.map(
                    candidate => candidate.phone
                )
            ).map(phone =>

                candidates.find(
                    candidate =>
                        candidate.phone === phone
                )!

            );

        uniquePhones.sort(
            (a, b) =>
                b.score - a.score
        );

        return uniquePhones[0].phone;

    }

    private score(
        text: string
    ): number {

        let score = 0;

        for (const keyword in this.PRIORITY) {

            if (
                text.includes(keyword)
            ) {

                score = Math.max(
                    score,
                    this.PRIORITY[keyword]
                );

            }

        }

        return score;

    }

    private normalizePhone(
        phone: string
    ): string {

        let value =
            normalizeWhitespace(phone);

        value = value.replace(
            /[^+\d\s()-]/g,
            ""
        );

        value = value
            .replace(/\s+/g, " ")
            .trim();

        const digits =
            value.replace(/\D/g, "");

        if (
            digits.length < 8
        ) {
            return "";
        }

        return value;

    }

}

export default new PhoneExtractor();