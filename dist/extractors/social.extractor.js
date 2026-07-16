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
Object.defineProperty(exports, "__esModule", { value: true });
const cheerio = __importStar(require("cheerio"));
class SocialExtractor {
    PLATFORM_PATTERNS = [
        { platform: "LinkedIn", pattern: /linkedin\.com/i, priority: 100 },
        { platform: "Facebook", pattern: /facebook\.com/i, priority: 80 },
        { platform: "Twitter/X", pattern: /(twitter\.com|x\.com)/i, priority: 70 },
        { platform: "Instagram", pattern: /instagram\.com/i, priority: 60 },
    ];
    /**
     * "Share this page" buttons and the platform's own generic
     * account pages (signup/login) — never the company's own page.
     */
    REJECT_PATTERNS = [
        /sharer/i,
        /share-offsite/i,
        /intent\/tweet/i,
        /share\.php/i,
        /\/sharing\//i,
        /\/share\//i,
        /api\.whatsapp\.com\/send/i,
        /linkedin\.com\/signup/i,
        /linkedin\.com\/uas\/login/i,
        /linkedin\.com\/login/i,
        /facebook\.com\/login/i,
        /facebook\.com\/sharer/i,
        /twitter\.com\/(intent|login|signup)/i,
        /x\.com\/(intent|login|signup)/i,
        /instagram\.com\/accounts\/(login|signup)/i,
    ];
    /**
     * A LinkedIn company page is far more useful than a personal
     * profile picked up from an "about the founder" blurb — prefer
     * it when both are present on the same site.
     */
    LINKEDIN_COMPANY_BONUS = 10;
    extract(pages) {
        const candidates = [];
        for (const page of pages) {
            let $;
            try {
                $ = cheerio.load(page.html);
            }
            catch {
                continue;
            }
            $("a[href]").each((_, element) => {
                const href = $(element).attr("href");
                if (!href) {
                    return;
                }
                if (this.REJECT_PATTERNS.some(pattern => pattern.test(href))) {
                    return;
                }
                for (const { platform, pattern, priority } of this.PLATFORM_PATTERNS) {
                    if (!pattern.test(href)) {
                        continue;
                    }
                    let score = priority;
                    if (platform === "LinkedIn" && /linkedin\.com\/company\//i.test(href)) {
                        score += this.LINKEDIN_COMPANY_BONUS;
                    }
                    candidates.push({ platform, url: href, priority: score });
                    break;
                }
            });
        }
        if (!candidates.length) {
            return null;
        }
        candidates.sort((a, b) => b.priority - a.priority);
        return candidates[0].url;
    }
}
exports.default = new SocialExtractor();
