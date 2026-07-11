export interface CompanyInput {
    companyName: string;
    website: string;
}

export interface CompanyResult {
    companyName: string;

    website: string;

    domain: string;

    email: string | null;

    phone: string | null;

    address: string | null;

    logoLink: string | null;

    about: string | null;

    status: "SUCCESS" | "FAILED";

    error: string | null;
}