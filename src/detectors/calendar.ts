import { exec } from 'child_process';
import util from 'util';
import { Commitment } from '../core/types';
import { RuleMatcher } from './ruleMatcher';
import { PactosConfig } from '../config';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import os from 'os';

const execAsync = util.promisify(exec);

export class CalendarDetector {
    private matcher: RuleMatcher;

    constructor(config: PactosConfig) {
        this.matcher = new RuleMatcher(config);
    }

    public async scan(): Promise<Commitment[]> {
        // Step 1: Ensure Calendar.app is running via shell (more reliable than AppleScript)
        try {
            await execAsync('open -g -a Calendar'); // -g opens in background
            // Give it a moment to start up
            await new Promise(resolve => setTimeout(resolve, 3000));
        } catch {
            console.warn('Could not launch Calendar.app. Skipping calendar scan.');
            return [];
        }

        // Step 2: Now run the AppleScript to query events
        const scriptContent = `
tell application "Calendar"
    set today to current date
    set time of today to 0
    set tomorrow to today + (1 * days)

    set output to ""

    repeat with cal in every calendar
        try
            set todaysEvents to (every event of cal whose start date is greater than or equal to today and start date is less than tomorrow)
            repeat with ev in todaysEvents
                try
                    set evSummary to summary of ev
                    set evDesc to description of ev
                    if evDesc is missing value then set evDesc to ""
                    set evId to uid of ev
                    set output to output & evId & "|||" & evSummary & "|||" & evDesc & "===ENDEVT==="
                end try
            end repeat
        end try
    end repeat

    return output
end tell
`;
        const tmpScript = path.join(os.tmpdir(), 'pactos_calendar.scpt');

        try {
            fs.writeFileSync(tmpScript, scriptContent, 'utf8');
            const { stdout } = await execAsync(`osascript ${tmpScript}`, { timeout: 30000 });
            const rawEvents = stdout.split('===ENDEVT===').filter(e => e.trim().length > 0);

            const newCommitments: Commitment[] = [];

            for (const raw of rawEvents) {
                const parts = raw.split('|||');
                const id = (parts[0] || '').trim();
                const summary = (parts[1] || '').trim();
                const desc = (parts[2] || '').trim();
                const textToAnalyze = `${summary} ${desc}`;
                const match = this.matcher.analyzeText(textToAnalyze);

                if (match.isCommitment) {
                    const hashId = crypto.createHash('md5').update('cal_' + id).digest('hex');
                    newCommitments.push({
                        id: hashId,
                        source: 'calendar',
                        text: textToAnalyze.substring(0, 500),
                        detectedAt: Date.now(),
                        deadline: match.deadline?.getTime(),
                        status: 'OBSERVING',
                        escalations: [],
                        context: summary
                    });
                }
            }

            return newCommitments;
        } catch (err) {
            console.error('Failed to scan Calendar:', (err as Error).message);
            return [];
        } finally {
            try { fs.unlinkSync(tmpScript); } catch { /* ignore */ }
        }
    }
}
