import fs from "fs";
import path from "path";
import * as XLSX from "xlsx";

import {
    CompanyInput,
    CompanyResult,
} from "../types/company";

import { normalizeWebsite } from "../utils/url";

const OUTPUT_DIR = "output";

fs.mkdirSync(OUTPUT_DIR, {
    recursive: true,
});

const COMPANY_HEADERS = [
    "LEGAL NAME",
    "COMPANY NAME",
    "COMPANY",
    "NAME",
];

const WEBSITE_HEADERS = [
    "WEBSITE",
    "URL",
    "DOMAIN",
];

function normalizeHeader(header: string): string {
    return header
        .trim()
        .replace(/[_-]/g, " ")
        .replace(/\s+/g, " ")
        .toUpperCase();
}

function findHeader(
    headers: string[],
    possibleHeaders: string[]
): string | undefined {

    return headers.find(header =>
        possibleHeaders.includes(
            normalizeHeader(header)
        )
    );

}

export function readCompaniesFromExcel(
    filePath: string
): CompanyInput[] {

    const workbook =
        XLSX.readFile(filePath);

    const firstSheet =
        workbook.SheetNames[0];

    if (!firstSheet) {
        throw new Error(
            "Excel file does not contain any worksheets."
        );
    }

    const sheet =
        workbook.Sheets[firstSheet];

    const rows =
        XLSX.utils.sheet_to_json<
            Record<string, unknown>
        >(sheet, {
            defval: "",
        });

    if (!rows.length) {
        throw new Error(
            "Excel file is empty."
        );
    }

    const headers =
        Object.keys(rows[0]);

    const companyHeader =
        findHeader(
            headers,
            COMPANY_HEADERS
        );

    const websiteHeader =
        findHeader(
            headers,
            WEBSITE_HEADERS
        );

    if (
        !companyHeader ||
        !websiteHeader
    ) {

        throw new Error(
            `Excel must contain one company column (${COMPANY_HEADERS.join(
                ", "
            )}) and one website column (${WEBSITE_HEADERS.join(", ")}).`
        );

    }

    const companies: CompanyInput[] = [];

    for (const row of rows) {

        const companyName = String(
            row[companyHeader] ?? ""
        ).trim();

        const website =
            normalizeWebsite(
                String(
                    row[websiteHeader] ?? ""
                )
            );

        if (
            !companyName ||
            !website
        ) {

            console.warn(
                `Skipping invalid row -> Company: "${companyName}", Website: "${row[websiteHeader]}"`
            );

            continue;

        }

        companies.push({

            companyName,

            website,

        });

    }

    return companies;

}

export function writeResultsToExcel(
    companies: CompanyResult[]
): string {

    const rows = companies.map(
        company => ({

            "Company Name":
                company.companyName,

            "Website":
                company.website,

            "Domain":
                company.domain,

            "Email":
                company.email ?? "",

            "Phone":
                company.phone ?? "",

            "Address":
                company.address ?? "",

            "Logo Link":
                company.logoLink ?? "",

            "About":
                company.about ?? "",

            "Status":
                company.status,

            "Error":
                company.error ?? "",

        })
    );

    const worksheet =
        XLSX.utils.json_to_sheet(
            rows
        );

    worksheet["!cols"] = [

        { wch: 35 }, // Company

        { wch: 35 }, // Website

        { wch: 25 }, // Domain

        { wch: 35 }, // Email

        { wch: 20 }, // Phone

        { wch: 45 }, // Address

        { wch: 45 }, // Logo

        { wch: 80 }, // About

        { wch: 12 }, // Status

        { wch: 40 }, // Error

    ];

    worksheet["!freeze"] = {

        xSplit: 0,

        ySplit: 1,

    };

    const workbook =
        XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(
        workbook,
        worksheet,
        "Companies"
    );

    const outputPath = path.resolve(
        OUTPUT_DIR,
        `results_${Date.now()}.xlsx`
    );

    XLSX.writeFile(
        workbook,
        outputPath
    );

    return outputPath;

}