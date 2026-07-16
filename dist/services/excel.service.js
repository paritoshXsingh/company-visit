"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.readCompaniesFromExcel = readCompaniesFromExcel;
exports.writeResultsToExcel = writeResultsToExcel;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const XLSX = __importStar(require("xlsx"));
const url_1 = require("../utils/url");
const constants_1 = require("../utils/constants");
const OUTPUT_DIR = "output";
fs_1.default.mkdirSync(OUTPUT_DIR, { recursive: true });
const COMPANY_HEADERS = ["LEGAL NAME", "COMPANY NAME", "COMPANY", "NAME"];
const WEBSITE_HEADERS = ["WEBSITE", "URL", "DOMAIN"];
// Excel's real hard limit is 32,767 characters per cell.
// Leave headroom so our own "...[truncated]" suffix never pushes
// a borderline-length value back over the limit.
const EXCEL_CELL_LIMIT = 32000;
function safeCell(value) {
    if (!value) {
        return "";
    }
    if (value.length <= EXCEL_CELL_LIMIT) {
        return value;
    }
    return value.slice(0, EXCEL_CELL_LIMIT - 20) + "...[truncated]";
}
function normalizeHeader(header) {
    return header
        .trim()
        .replace(/[_-]/g, " ")
        .replace(/\s+/g, " ")
        .toUpperCase();
}
function findHeader(headers, possibleHeaders) {
    return headers.find(header => possibleHeaders.includes(normalizeHeader(header)));
}
function readCompaniesFromExcel(filePath) {
    const workbook = XLSX.readFile(filePath);
    const firstSheet = workbook.SheetNames[0];
    if (!firstSheet) {
        throw new Error("Excel file does not contain any worksheets.");
    }
    const sheet = workbook.Sheets[firstSheet];
    const rows = XLSX.utils.sheet_to_json(sheet, {
        defval: "",
    });
    if (!rows.length) {
        throw new Error("Excel file is empty.");
    }
    const headers = Object.keys(rows[0]);
    const companyHeader = findHeader(headers, COMPANY_HEADERS);
    const websiteHeader = findHeader(headers, WEBSITE_HEADERS);
    if (!companyHeader || !websiteHeader) {
        throw new Error(`Excel must contain one company column (${COMPANY_HEADERS.join(", ")}) and one website column (${WEBSITE_HEADERS.join(", ")}).`);
    }
    const companies = [];
    const seen = new Set();
    for (const row of rows) {
        const companyName = String(row[companyHeader] ?? "").trim();
        const website = (0, url_1.normalizeWebsite)(String(row[websiteHeader] ?? ""));
        if (!companyName || !website) {
            console.warn(`Skipping invalid row -> Company: "${companyName}", Website: "${row[websiteHeader]}"`);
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
function writeResultsToExcel(companies, outputPath) {
    const rows = companies.map(company => {
        const row = {
            "Company Name": safeCell(company.companyName),
            "Website": safeCell(company.website),
            "Domain": safeCell(company.domain),
        };
        for (let i = 0; i < constants_1.MAX_EMAILS; i++) {
            row[`Email ${i + 1}`] = safeCell(company.emails[i]);
        }
        for (let i = 0; i < constants_1.MAX_PHONES; i++) {
            row[`Contact ${i + 1}`] = safeCell(company.phones[i]);
        }
        for (let i = 0; i < constants_1.MAX_ADDRESSES; i++) {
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
    fs_1.default.mkdirSync(path_1.default.dirname(outputPath), { recursive: true });
    XLSX.writeFile(workbook, outputPath);
    return outputPath;
}
