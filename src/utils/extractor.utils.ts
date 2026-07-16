import { PageData, PageType } from "../types/page";

export function getPagesByPriority(
    pages: PageData[],
    priority: PageType[]
): PageData[] {

    const ordered: PageData[] = [];

    for (const type of priority) {
        ordered.push(
            ...pages.filter(page => page.type === type)
        );
    }

    return ordered;
}

export function normalizeWhitespace(text: string): string {
    return text
        .replace(/\s+/g, " ")
        .trim();
}

export function unique(values: string[]): string[] {
    return [...new Set(values)];
}

export function getFirstPage(
    pages: PageData[],
    type: PageType
): PageData | undefined {
    return pages.find(page => page.type === type);
}

export function cleanParagraph(text: string): string {

    return normalizeWhitespace(
        text
            .replace(/[•●▪]/g, " ")
            .replace(/\t/g, " ")
            .replace(/\r/g, " ")
    );

}

/**
 * Detects concatenated nav/menu text like
 * "Skip to content .Design .UI/UX .Web Dev" — a period
 * directly followed by a capital letter with no space is
 * a strong signal of stitched-together nav items rather
 * than real prose.
 */
export function looksLikeNavigationGarbage(text: string): boolean {

    const stitchedDots =
        (text.match(/\.[A-Z]/g) ?? []).length;

    if (stitchedDots > 2) {
        return true;
    }

    const words = text.split(/\s+/).filter(Boolean);

    if (words.length < 10) {
        return true;
    }

    return false;

}

/**
 * Top-N helper: given scored candidates, dedupe by value
 * and return the top `max` by score, highest first.
 */
export function topN<T extends { score: number }>(
    candidates: T[],
    getValue: (candidate: T) => string,
    max: number
): T[] {

    const byValue = new Map<string, T>();

    for (const candidate of candidates) {

        const value = getValue(candidate);

        const existing = byValue.get(value);

        if (!existing || candidate.score > existing.score) {
            byValue.set(value, candidate);
        }

    }

    return [...byValue.values()]
        .sort((a, b) => b.score - a.score)
        .slice(0, max);

}