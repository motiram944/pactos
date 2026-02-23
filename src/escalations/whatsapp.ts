import { Client, LocalAuth } from 'whatsapp-web.js';
import qrcode from 'qrcode-terminal';
import { Commitment } from '../core/types';

export class WhatsAppEscalator {
    private client: Client;
    private isReady: boolean = false;
    private targetNumber: string | null = null; // Can be configured later

    constructor() {
        this.client = new Client({
            authStrategy: new LocalAuth({ dataPath: './whatsapp-auth' }),
            puppeteer: {
                headless: true,
                args: ['--no-sandbox', '--disable-setuid-sandbox']
            }
        });

        this.client.on('qr', (qr) => {
            console.log('WhatsApp QR Code received. Please scan to link your account for Level 2 Escalations:');
            qrcode.generate(qr, { small: true });
        });

        this.client.on('ready', () => {
            console.log('WhatsApp Client is ready!');
            this.isReady = true;
        });

        this.client.on('authenticated', () => {
            console.log('WhatsApp authenticated successfully.');
        });

        this.client.on('auth_failure', msg => {
            console.error('WhatsApp authentication failed:', msg);
        });

        this.client.initialize();
    }

    public async sendMessage(commitment: Commitment): Promise<void> {
        if (!this.isReady) {
            console.log(`[Level 2] WhatsApp client not ready. Skipping message for ${commitment.id}`);
            return;
        }

        try {
            // If we don't have a target number, we can send it to ourselves ("Me")
            // To send to self: `client.info.wid._serialized` gives the logged in user's ID
            const target = this.targetNumber || this.client.info.wid._serialized;

            const message = `🚨 *PACTOS LEVEL 2 ESCALATION* 🚨\n\nPending Commitment:\n"${commitment.context}"\n\nYou committed to this in ${commitment.source}. No action has been detected. Please resolve.`;

            await this.client.sendMessage(target, message);
            console.log(`[Level 2] Sent WhatsApp escalation for ${commitment.id}`);
        } catch (err) {
            console.error('Failed to send WhatsApp message:', err);
        }
    }
}
