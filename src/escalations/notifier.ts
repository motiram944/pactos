import notifier from 'node-notifier';
import { Commitment } from '../core/types';

export class DesktopNotifier {
    public async notify(commitment: Commitment): Promise<void> {
        notifier.notify({
            title: 'PACTOS Escalation: Level 1',
            message: `Pending Commitment: ${commitment.context || 'Unknown'}\nYou committed to this in ${commitment.source === 'email' ? 'an email' : 'a calendar event'}.`,
            sound: true,
            wait: true
        });
        console.log(`[Level 1] Sent desktop notification for ${commitment.id}`);
    }
}
