import fs from 'fs';
import path from 'path';
import { Commitment } from '../core/types';

const logPath = path.resolve(process.cwd(), 'data', 'accountability_summaries.log');

export class SummaryEscalator {
    constructor() {
        const dataDir = path.dirname(logPath);
        if (!fs.existsSync(dataDir)) {
            fs.mkdirSync(dataDir, { recursive: true });
        }
    }

    public async logFailure(commitment: Commitment): Promise<void> {
        const timestamp = new Date().toISOString();
        const entry = `[${timestamp}] ❌ LEVEL 4 FAILURE:
ID: ${commitment.id}
Source: ${commitment.source}
Context: ${commitment.context || 'Unknown'}
Detected At: ${new Date(commitment.detectedAt).toISOString()}
--------------------------------------------------\n`;

        fs.appendFileSync(logPath, entry, 'utf8');
        console.log(`[Level 4] End of day accountability summary logged for ${commitment.id}`);
    }
}
