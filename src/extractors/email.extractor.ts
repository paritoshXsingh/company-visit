import { PageData } from "../types/page";

import {
    getPagesByPriority,
    topN,
} from "../utils/extractor.utils";

import { MAX_EMAILS } from "../utils/constants";

interface EmailCandidate {
    email: string;
    score: number;
}

class EmailExtractor {

    private readonly EMAIL_REGEX =
        /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;

    private readonly PRIORITY: Record<string, number> = {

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

    private readonly IGNORE = [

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
    public extract(pages: PageData[]): string[] {

        const orderedPages = getPagesByPriority(
            pages,
            ["CONTACT", "HOME", "ABOUT", "LOCATION", "TEAM", "CAREERS"]
        );

        const candidates: EmailCandidate[] = [];

        for (const page of orderedPages) {

            const textMatches = page.text.match(this.EMAIL_REGEX);

            if (textMatches) {
                for (const email of textMatches) {
                    this.addCandidate(candidates, email);
                }
            }

            const mailtoMatches = page.html.match(
                /mailto:([A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})/gi
            );

            if (mailtoMatches) {
                for (const link of mailtoMatches) {
                    this.addCandidate(
                        candidates,
                        link.replace(/^mailto:/i, "")
                    );
                }
            }

        }

        const ranked = topN(
            candidates,
            candidate => candidate.email,
            MAX_EMAILS
        );

        return ranked.map(candidate => candidate.email);

    }

    private addCandidate(
        candidates: EmailCandidate[],
        rawEmail: string
    ): void {

        const email = rawEmail.trim().toLowerCase();

        if (!email) {
            return;
        }

        if (this.IGNORE.some(bad => email.includes(bad))) {
            return;
        }

        candidates.push({ email, score: this.score(email) });

    }

    private score(email: string): number {

        let score = 0;

        for (const prefix in this.PRIORITY) {
            if (email.startsWith(prefix)) {
                score = Math.max(score, this.PRIORITY[prefix]);
            }
        }

        return score;

    }

}

export default new EmailExtractor();