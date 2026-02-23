import { Commitment } from '../core/types';
import { MailObserver } from './mailObserver';
import { DirectoryObserver } from './directoryObserver';

export class ActionEvaluator {
    private mailObserver: MailObserver;
    private dirObserver: DirectoryObserver;

    constructor(mailObserver: MailObserver, dirObserver: DirectoryObserver) {
        this.mailObserver = mailObserver;
        this.dirObserver = dirObserver;
    }

    /**
     * Evaluates if there is proof of action for a given commitment.
     */
    public async evaluate(commitment: Commitment): Promise<boolean> {
        const isEmailCommitment = commitment.source === 'email';

        if (isEmailCommitment && commitment.sender) {
            // Check if we replied to the sender
            const recentSentMails = await this.mailObserver.getRecentSentMails();
            const replied = recentSentMails.some(mail => {
                // Did we send an email to them after we detected the commitment?
                // Note: AppleScript date might not parse perfectly, fallback to basic sender match
                // Or if subject contains "Re: " + original subject
                const matchesSender = mail.to.includes(commitment.sender!);
                const isReplay = mail.subject.toLowerCase().includes('re:');
                return matchesSender && isReplay;
            });

            if (replied) {
                console.log(`Action proof found: Replied to ${commitment.sender}`);
                return true;
            }
        }

        // Check if we modified files (e.g. proof of work done)
        // Heuristic: If commitment context has a keyword matching a modified file name
        const recentFiles = this.dirObserver.getRecentModifications(commitment.detectedAt);
        if (recentFiles.length > 0) {
            for (const fileEvent of recentFiles) {
                // very basic heuristic: does the filename share a word with the commitment context?
                const filename = fileEvent.filePath.toLowerCase();
                // Just as an example, if the context is "Send financial report", and we edit "report.pdf", we count it.
                const contextWords = commitment.context?.toLowerCase().split(' ') || [];
                const hasMatch = contextWords.some(w => w.length > 4 && filename.includes(w));
                if (hasMatch) {
                    console.log(`Action proof found: Modified file matching context: ${fileEvent.filePath}`);
                    return true;
                }
            }
        }

        return false;
    }
}
