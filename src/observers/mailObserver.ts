import { exec } from 'child_process';
import util from 'util';
import fs from 'fs';
import path from 'path';
import os from 'os';

const execAsync = util.promisify(exec);

export class MailObserver {
    /**
     * Returns a list of sent email subjects or recipients in the last 24 hours.
     * Iterates over ALL mail accounts and tries multiple sent-mailbox names
     * so it works regardless of account type (iCloud, Gmail, Exchange, etc.).
     */
    public async getRecentSentMails(): Promise<{ to: string; subject: string; date: Date }[]> {
        // Write the AppleScript to a temp file to avoid shell-quoting nightmares
        const scriptContent = `
tell application "Mail"
    set output to ""
    set oneDayAgo to (current date) - (1 * days)

    repeat with acct in every account
        try
            -- Try multiple common sent-mailbox names
            set sentBox to missing value
            repeat with boxName in {"Sent Messages", "Sent", "Sent Mail"}
                try
                    set sentBox to mailbox boxName of acct
                    exit repeat
                end try
            end repeat

            if sentBox is not missing value then
                set recentMessages to (every message of sentBox whose date sent is greater than or equal to oneDayAgo)
                repeat with msg in recentMessages
                    try
                        set msgTo to address of first to recipient of msg
                        set msgSubj to subject of msg
                        set msgDate to date sent of msg as text
                        set output to output & msgTo & "|||" & msgSubj & "|||" & msgDate & "===ENDSENT==="
                    end try
                end repeat
            end if
        end try
    end repeat

    return output
end tell
`;
        const tmpScript = path.join(os.tmpdir(), 'pactos_sent_mail.scpt');

        try {
            fs.writeFileSync(tmpScript, scriptContent, 'utf8');
            const { stdout } = await execAsync(`osascript ${tmpScript}`);
            const rawSent = stdout.split('===ENDSENT===').filter(m => m.trim().length > 0);

            return rawSent.map(raw => {
                const parts = raw.split('|||');
                return {
                    to: (parts[0] || '').trim(),
                    subject: (parts[1] || '').trim(),
                    date: new Date(parts[2] || '')
                };
            });
        } catch (err) {
            console.error('Failed to get recent sent mails:', err);
            return [];
        } finally {
            try { fs.unlinkSync(tmpScript); } catch { /* ignore cleanup failure */ }
        }
    }
}
