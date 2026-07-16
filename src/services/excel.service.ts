import fs from "fs";
import path from "path";
import * as XLSX from "xlsx";

import { CompanyInput, CompanyResult } from "../types/company";
import { normalizeWebsite } from "../utils/url";
import { MAX_EMAILS, MAX_PHONES, MAX_ADDRESSES } from "../utils/constants";

const OUTPUT_DIR = "output";

fs.mkdirSync(OUTPUT_DIR, { recursive: true });

const COMPANY_HEADERS = ["LEGAL NAME", "COMPANY NAME", "COMPANY", "NAME"];
const WEBSITE_HEADERS = ["WEBSITE", "URL", "DOMAIN"];

// Excel's real hard limit is 32,767 characters per cell.
// Leave headroom so our own "...[truncated]" suffix never pushes
// a borderline-length value back over the limit.
const EXCEL_CELL_LIMIT = 32000;

function safeCell(value: string | null | undefined): string {

    if (!value) {
        return "";
    }

    if (value.length <= EXCEL_CELL_LIMIT) {
        return value;
    }

    return value.slice(0, EXCEL_CELL_LIMIT - 20) + "...[truncated]";

}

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
        possibleHeaders.includes(normalizeHeader(header))
    );
}

export function readCompaniesFromExcel(
    filePath: string
): CompanyInput[] {

    const workbook = XLSX.readFile(filePath);

    const firstSheet = workbook.SheetNames[0];

    if (!firstSheet) {
        throw new Error("Excel file does not contain any worksheets.");
    }

    const sheet = workbook.Sheets[firstSheet];

    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
        defval: "",
    });

    if (!rows.length) {
        throw new Error("Excel file is empty.");
    }

    const headers = Object.keys(rows[0]);

    const companyHeader = findHeader(headers, COMPANY_HEADERS);
    const websiteHeader = findHeader(headers, WEBSITE_HEADERS);

    if (!companyHeader || !websiteHeader) {
        throw new Error(
            `Excel must contain one company column (${COMPANY_HEADERS.join(", ")}) and one website column (${WEBSITE_HEADERS.join(", ")}).`
        );
    }

    const companies: CompanyInput[] = [];
    const seen = new Set<string>();

    for (const row of rows) {

        const companyName = String(row[companyHeader] ?? "").trim();

        const website = normalizeWebsite(
            String(row[websiteHeader] ?? "")
        );

        if (!companyName || !website) {
            console.warn(
                `Skipping invalid row -> Company: "${companyName}", Website: "${row[websiteHeader]}"`
            );
            continue;
        }

        const dedupeKey = `${companyName.toLowerCase()}|${website.toLowerCase()}`;

        if (seen.has(dedupeKey)) {
            continue;
        }

        seen.add(dedupeKey);

        companies.push({ companyName, website });

    }

    return companies;

}

export function writeResultsToExcel(
    companies: CompanyResult[],
    outputPath: string
): string {

    const rows = companies.map(company => {

        const row: Record<string, string> = {
            "Company Name": safeCell(company.companyName),
            "Website": safeCell(company.website),
            "Domain": safeCell(company.domain),
        };

        for (let i = 0; i < MAX_EMAILS; i++) {
            row[`Email ${i + 1}`] = safeCell(company.emails[i]);
        }

        for (let i = 0; i < MAX_PHONES; i++) {
            row[`Contact ${i + 1}`] = safeCell(company.phones[i]);
        }

        for (let i = 0; i < MAX_ADDRESSES; i++) {
            row[`Address ${i + 1}`] = safeCell(company.addresses[i]);
        }

        row["Logo Link"] = safeCell(company.logoLink);
        row["Social Link"] = company.social ? safeCell(company.social) : "NA";
        row["About"] = safeCell(company.about);
        row["Site Reachable"] = company.siteReachable ? "Yes" : "No";
        row["Status"] = safeCell(company.status);
        row["Missing Fields"] = safeCell(company.missingFields.join(", "));
        row["Error"] = safeCell(company.error);

        return row;

    });

    const worksheet = XLSX.utils.json_to_sheet(rows);

    worksheet["!cols"] = [
        { wch: 35 }, // Company
        { wch: 35 }, // Website
        { wch: 25 }, // Domain
        { wch: 30 }, { wch: 30 }, { wch: 30 }, // Email 1-3
        { wch: 20 }, { wch: 20 }, { wch: 20 }, { wch: 20 }, // Contact 1-4
        { wch: 45 }, { wch: 45 }, { wch: 45 }, // Address 1-3
        { wch: 45 }, // Logo
        { wch: 35 }, // Social Link
        { wch: 80 }, // About
        { wch: 14 }, // Site Reachable
        { wch: 12 }, // Status
        { wch: 30 }, // Missing Fields
        { wch: 40 }, // Error
    ];

    worksheet["!freeze"] = { xSplit: 0, ySplit: 1 };

    const workbook = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(workbook, worksheet, "Companies");

    fs.mkdirSync(path.dirname(outputPath), { recursive: true });

    XLSX.writeFile(workbook, outputPath);

    return outputPath;

}