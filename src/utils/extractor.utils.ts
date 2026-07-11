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