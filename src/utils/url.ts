const INVALID_VALUES = new Set([
    "",
    "NA",
    "N/A",
    "NULL",
    "NONE",
    "-",
    "--",
]);

export function normalizeWebsite(rawWebsite: string): string | null {
    if (!rawWebsite) {
        return null;
    }

    let website = rawWebsite.trim();

    if (INVALID_VALUES.has(website.toUpperCase())) {
        return null;
    }

    if (!website.startsWith("http://") && !website.startsWith("https://")) {
        website = `https://${website}`;
    }

    try {
        const url = new URL(website);

        if (!url.hostname || !url.hostname.includes(".")) {
            return null;
        }

        return url.toString();
    } catch {
        return null;
    }
}

export function extractDomain(website: string): string {
    try {
        return new URL(website).hostname.replace(/^www\./, "");
    } catch {
        return "";
    }
}