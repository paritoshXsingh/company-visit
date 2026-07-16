"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getPagesByPriority = getPagesByPriority;
exports.normalizeWhitespace = normalizeWhitespace;
exports.unique = unique;
exports.getFirstPage = getFirstPage;
exports.cleanParagraph = cleanParagraph;
exports.looksLikeNavigationGarbage = looksLikeNavigationGarbage;
exports.topN = topN;
function getPagesByPriority(pages, priority) {
    const ordered = [];
    for (const type of priority) {
        ordered.push(...pages.filter(page => page.type === type));
    }
    return ordered;
}
function normalizeWhitespace(text) {
    return text
        .replace(/\s+/g, " ")
        .trim();
}
function unique(values) {
    return [...new Set(values)];
}
function getFirstPage(pages, type) {
    return pages.find(page => page.type === type);
}
function cleanParagraph(text) {
    return normalizeWhitespace(text
        .replace(/[•●▪]/g, " ")
        .replace(/\t/g, " ")
        .replace(/\r/g, " "));
}
/**
 * Detects concatenated nav/menu text like
 * "Skip to content .Design .UI/UX .Web Dev" — a period
 * directly followed by a capital letter with no space is
 * a strong signal of stitched-together nav items rather
 * than real prose.
 */
function looksLikeNavigationGarbage(text) {
    const stitchedDots = (text.match(/\.[A-Z]/g) ?? []).length;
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
function topN(candidates, getValue, max) {
    const byValue = new Map();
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
