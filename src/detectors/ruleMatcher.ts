import { PactosConfig } from '../config';

export interface MatchResult {
    isCommitment: boolean;
    matchedKeywords: string[];
    matchedTimebounds: string[];
    deadline?: Date; // parsed from timebound if possible
}

export class RuleMatcher {
    private config: PactosConfig;

    constructor(config: PactosConfig) {
        this.config = config;
    }

    public analyzeText(text: string): MatchResult {
        const rawText = text.toLowerCase();

        // 1. Detect Commitment Keywords
        const matchedKeywords: string[] = [];
        for (const kw of this.config.keywords.commitment) {
            // simple boundary match
            const regex = new RegExp(`\\b${kw}\\b`, 'i');
            if (regex.test(rawText)) {
                matchedKeywords.push(kw);
            }
        }

        // 2. Detect Timebound Keywords
        const matchedTimebounds: string[] = [];
        for (const tb of this.config.keywords.timebound) {
            const regex = new RegExp(`\\b${tb}\\b`, 'i');
            if (regex.test(rawText)) {
                matchedTimebounds.push(tb);
            }
        }

        const isCommitment = matchedKeywords.length > 0 && matchedTimebounds.length > 0;

        let deadline: Date | undefined;
        if (isCommitment) {
            deadline = this.estimateDeadline(matchedTimebounds);
        }

        return {
            isCommitment,
            matchedKeywords,
            matchedTimebounds,
            deadline
        };
    }

    private estimateDeadline(timebounds: string[]): Date {
        // Very rudimentary rule-based deterministic parsing
        const now = new Date();
        const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 17, 0, 0); // 5 PM default EOD

        if (timebounds.includes('eod') || timebounds.includes('today')) {
            // If it's already past 5 PM, maybe it means midnight, but let's stick to 23:59:59 for max bounds
            endOfDay.setHours(23, 59, 59, 999);
            return endOfDay;
        }

        if (timebounds.includes('tomorrow')) {
            const tomorrow = new Date(endOfDay);
            tomorrow.setDate(tomorrow.getDate() + 1);
            return tomorrow;
        }

        // Default fallback: 24 hours from now
        const fallback = new Date(now);
        fallback.setHours(fallback.getHours() + 24);
        return fallback;
    }
}
