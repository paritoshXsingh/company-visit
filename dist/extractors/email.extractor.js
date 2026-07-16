"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const extractor_utils_1 = require("../utils/extractor.utils");
const constants_1 = require("../utils/constants");
class EmailExtractor {
    EMAIL_REGEX = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
    PRIORITY = {
        "info@": 100,
        "contact@": 95,
        "support@": 90,
        "sales@": 85,
        "hello@": 80,
        "office@": 75,
        "admin@": 60,
        "hr@": 50,
        "career@": 40,
        "careers@": 40,
    };
    IGNORE = [
        "noreply@",
        "no-reply@",
        "donotreply@",
        "do-not-reply@",
        "example@",
        "test@",
        "sentry@",
        "wixpress.com",
        ".png",
        ".jpg",
        ".gif",
        ".svg",
    ];
    /**
     * Returns up to MAX_EMAILS ranked emails.
     */
    extract(pages) {
        const orderedPages = (0, extractor_utils_1.getPagesByPriority)(pages, ["CONTACT", "HOME", "ABOUT", "LOCATION", "TEAM", "CAREERS"]);
        const candidates = [];
        for (const page of orderedPages) {
            const textMatches = page.text.match(this.EMAIL_REGEX);
            if (textMatches) {
                for (const email of textMatches) {
                    this.addCandidate(candidates, email);
                }
            }
            const mailtoMatches = page.html.match(/mailto:([A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})/gi);
            if (mailtoMatches) {
                for (const link of mailtoMatches) {
                    this.addCandidate(candidates, link.replace(/^mailto:/i, ""));
                }
            }
        }
        const ranked = (0, extractor_utils_1.topN)(candidates, candidate => candidate.email, constants_1.MAX_EMAILS);
        return ranked.map(candidate => candidate.email);
    }
    addCandidate(candidates, rawEmail) {
        const email = rawEmail.trim().toLowerCase();
        if (!email) {
            return;
        }
        if (this.IGNORE.some(bad => email.includes(bad))) {
            return;
        }
        candidates.push({ email, score: this.score(email) });
    }
    score(email) {
        let score = 0;
        for (const prefix in this.PRIORITY) {
            if (email.startsWith(prefix)) {
                score = Math.max(score, this.PRIORITY[prefix]);
            }
        }
        return score;
    }
}
exports.default = new EmailExtractor();
