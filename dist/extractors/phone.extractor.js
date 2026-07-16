"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const extractor_utils_1 = require("../utils/extractor.utils");
const constants_1 = require("../utils/constants");
class PhoneExtractor {
    PHONE_REGEX = /(?:\+\d{1,3}[\s-]?)?(?:\(?\d{2,5}\)?[\s-]?)?\d[\d\s()-]{7,}\d/g;
    PRIORITY = {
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
    IGNORE = ["fax"];
    /**
     * A bare "YYYY-YYYY" or "YYYY - YYYY" pattern (e.g. from a
     * company history/timeline section) looks like a phone number
     * to the digit-based regex above but never actually is one.
     */
    YEAR_RANGE_REGEX = /^(19|20)\d{2}\s*-\s*(19|20)\d{2}$/;
    extract(pages) {
        const orderedPages = (0, extractor_utils_1.getPagesByPriority)(pages, ["CONTACT", "LOCATION", "HOME", "ABOUT", "TEAM"]);
        const candidates = [];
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
        const ranked = (0, extractor_utils_1.topN)(candidates, candidate => candidate.phone, constants_1.MAX_PHONES);
        return ranked.map(candidate => candidate.phone);
    }
    score(text) {
        let score = 0;
        for (const keyword in this.PRIORITY) {
            if (text.includes(keyword)) {
                score = Math.max(score, this.PRIORITY[keyword]);
            }
        }
        return score;
    }
    normalizePhone(phone) {
        let value = (0, extractor_utils_1.normalizeWhitespace)(phone);
        value = value.replace(/[^+\d\s()-]/g, "");
        value = value.replace(/\s+/g, " ").trim();
        // Reject year ranges like "2008-2016" or "2017 - 2018" —
        // these come from company history/timeline sections and
        // pass the digit-count check below despite not being phones.
        if (this.YEAR_RANGE_REGEX.test(value)) {
            return "";
        }
        const digits = value.replace(/\D/g, "");
        if (digits.length < 8 || digits.length > 15) {
            return "";
        }
        return value;
    }
}
exports.default = new PhoneExtractor();
