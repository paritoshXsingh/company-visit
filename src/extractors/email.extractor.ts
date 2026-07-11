import { PageData } from "../types/page";

import {
    getPagesByPriority,
    unique,
} from "../utils/extractor.utils";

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

    ];

    public extract(
        pages: PageData[]
    ): string | null {

        const orderedPages =
            getPagesByPriority(
                pages,
                [
                    "CONTACT",
                    "HOME",
                    "ABOUT",
                    "LOCATION",
                    "TEAM",
                    "CAREERS",
                ]
            );

        const candidates: EmailCandidate[] = [];

        for (const page of orderedPages) {

            /**
             * Visible text
             */
            const textMatches =
                page.text.match(this.EMAIL_REGEX);

            if (textMatches) {

                for (const email of textMatches) {

                    this.addCandidate(
                        candidates,
                        email
                    );

                }

            }

            /**
             * mailto:
             */
            const mailtoMatches =
                page.html.match(
                    /mailto:([A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})/gi
                );

            if (mailtoMatches) {

                for (const link of mailtoMatches) {

                    this.addCandidate(
                        candidates,
                        link.replace(
                            /^mailto:/i,
                            ""
                        )
                    );

                }

            }

        }

        if (!candidates.length) {
            return null;
        }

        const uniqueEmails =
            unique(
                candidates.map(
                    candidate => candidate.email
                )
            ).map(email =>

                candidates.find(
                    candidate =>
                        candidate.email === email
                )!

            );

        uniqueEmails.sort(
            (a, b) =>
                b.score - a.score
        );

        return uniqueEmails[0].email;

    }

    private addCandidate(
        candidates: EmailCandidate[],
        rawEmail: string
    ): void {

        const email =
            rawEmail
                .trim()
                .toLowerCase();

        if (!email) {
            return;
        }

        if (
            this.IGNORE.some(prefix =>
                email.includes(prefix)
            )
        ) {
            return;
        }

        candidates.push({

            email,

            score: this.score(email),

        });

    }

    private score(
        email: string
    ): number {

        let score = 0;

        for (const prefix in this.PRIORITY) {

            if (
                email.startsWith(prefix)
            ) {

                score = Math.max(
                    score,
                    this.PRIORITY[prefix]
                );

            }

        }

        return score;

    }

}

export default new EmailExtractor();