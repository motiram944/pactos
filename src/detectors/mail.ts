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

export class EmailDetector {
    private matcher: RuleMatcher;

    constructor(config: PactosConfig) {
        this.matcher = new RuleMatcher(config);
    }

    public async scan(): Promise<Commitment[]> {
        const scriptContent = `
tell application "Mail"
    set output to ""
    set unreadMessages to (messages of inbox whose read status is false)
    repeat with msg in unreadMessages
        try
            set msgSender to sender of msg
            set msgSubject to subject of msg
            set msgContent to content of msg
            set msgId to message id of msg
            set output to output & msgId & "|||" & msgSender & "|||" & msgSubject & "|||" & msgContent & "===ENDMSG==="
        end try
    end repeat
    return output
end tell
`;
        const tmpScript = path.join(os.tmpdir(), 'pactos_mail_scan.scpt');

        try {
            fs.writeFileSync(tmpScript, scriptContent, 'utf8');
            const { stdout } = await execAsync(`osascript ${tmpScript}`, { timeout: 30000 });
            const rawMessages = stdout.split('===ENDMSG===').filter(m => m.trim().length > 0);

            const newCommitments: Commitment[] = [];

            for (const raw of rawMessages) {
                const parts = raw.split('|||');
                const id = (parts[0] || '').trim();
                const sender = (parts[1] || '').trim();
                const subject = (parts[2] || '').trim();
                const content = (parts[3] || '').trim();
                if (!content) continue;

                const textToAnalyze = `${subject} ${content}`;
                const match = this.matcher.analyzeText(textToAnalyze);

                if (match.isCommitment) {
                    const hashId = crypto.createHash('md5').update('email_' + id).digest('hex');
                    newCommitments.push({
                        id: hashId,
                        source: 'email',
                        text: textToAnalyze.substring(0, 500),
                        detectedAt: Date.now(),
                        deadline: match.deadline?.getTime(),
                        status: 'OBSERVING',
                        escalations: [],
                        sender,
                        context: subject
                    });
                }
            }

            return newCommitments;
        } catch (err) {
            console.error('Failed to scan Mail:', (err as Error).message);
            return [];
        } finally {
            try { fs.unlinkSync(tmpScript); } catch { /* ignore */ }
        }
    }
}
