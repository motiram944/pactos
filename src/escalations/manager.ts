import { Commitment } from '../core/types';
import { PactosConfig } from '../config';
import { DesktopNotifier } from './notifier';
import { WhatsAppEscalator } from './whatsapp';
import { OverlayEscalator } from './overlay';
import { SummaryEscalator } from './summary';

export class EscalationManager {
    private config: PactosConfig;
    private notifier: DesktopNotifier;
    private whatsapp: WhatsAppEscalator;
    private overlay: OverlayEscalator;
    private summary: SummaryEscalator;

    constructor(config: PactosConfig) {
        this.config = config;
        this.notifier = new DesktopNotifier();
        this.whatsapp = new WhatsAppEscalator();
        this.overlay = new OverlayEscalator();
        this.summary = new SummaryEscalator();
    }

    public async processEscalation(commitment: Commitment): Promise<void> {
        const now = Date.now();
        const timeSinceDetectionMs = now - commitment.detectedAt;
        const minutesSinceDetection = Math.floor(timeSinceDetectionMs / 1000 / 60);

        // Sort ladder by required delay ascending
        const ladder = [...this.config.escalationLadder].sort((a, b) => a.delayMinutes - b.delayMinutes);

        for (const step of ladder) {
            if (minutesSinceDetection >= step.delayMinutes) {
                // Has this step already been triggered?
                const alreadyTriggered = commitment.escalations.some(e => e.level === step.level);
                if (!alreadyTriggered) {
                    await this.triggerStep(step.method, commitment);

                    // Record the escalation
                    commitment.escalations.push({
                        level: step.level,
                        timestamp: now,
                        method: step.method
                    });
                }
            }
        }
    }

    private async triggerStep(method: string, commitment: Commitment) {
        switch (method) {
            case 'notification':
                await this.notifier.notify(commitment);
                break;
            case 'whatsapp':
                await this.whatsapp.sendMessage(commitment);
                break;
            case 'overlay':
                await this.overlay.showOverlay(commitment);
                break;
            case 'summary':
                await this.summary.logFailure(commitment);
                break;
            default:
                console.warn(`Unknown escalation method configured: ${method}`);
        }
    }
}
