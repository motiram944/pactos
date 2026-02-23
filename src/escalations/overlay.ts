import { exec } from 'child_process';
import util from 'util';
import { Commitment } from '../core/types';

const execAsync = util.promisify(exec);

export class OverlayEscalator {
    public async showOverlay(commitment: Commitment): Promise<void> {
        const text = `⚠️ PACTOS LEVEL 3 ESCALATION ⚠️\n\nYou have an unresolved commitment:\n${commitment.context}\n\nPlease action this immediately.`;

        // Using AppleScript to show an alert dialog that stays on top
        const script = `
      display dialog "${text}" buttons {"I Will Act Now"} default button 1 with title "PACTOS Overlay" with icon caution giving up after 300
    `;

        try {
            await execAsync(`osascript -e '${script.replace(/'/g, `'\\''`)}'`);
            console.log(`[Level 3] Displayed persistent overlay for ${commitment.id}`);
        } catch (err) {
            console.error('Failed to show overlay:', err);
        }
    }
}
