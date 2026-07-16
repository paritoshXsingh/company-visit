export interface CompanyInput {
    companyName: string;
    website: string;
}

export type CompanyStatus = "SUCCESS" | "PARTIAL" | "FAILED";

export interface CompanyResult {
    companyName: string;

    website: string;

    domain: string;

    emails: string[];

    phones: string[];

    addresses: string[];

    logoLink: string | null;

    about: string | null;

    social: string | null;

    status: CompanyStatus;

    /**
     * True if the website was successfully opened at all, even if
     * extraction afterward found little/nothing. False means we
     * never got a response from the site (down, blocked, DNS
     * failure, etc.) — a completely different failure mode from
     * "opened fine but had sparse content."
     */
    siteReachable: boolean;

    missingFields: string[];

    error: string | null;
}