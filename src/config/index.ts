import fs from 'fs';
import yaml from 'yaml';
import path from 'path';

export interface EscalationConfig {
    level: number;
    delayMinutes: number;
    method: 'notification' | 'whatsapp' | 'overlay' | 'summary';
}

export interface PactosConfig {
    keywords: {
        commitment: string[];
        timebound: string[];
    };
    trustedSenders: string[];
    escalationLadder: EscalationConfig[];
}

const configPath = path.resolve(process.cwd(), 'config.yml');

export function loadConfig(): PactosConfig {
    if (!fs.existsSync(configPath)) {
        throw new Error(`Configuration file not found at ${configPath}`);
    }
    const fileParts = fs.readFileSync(configPath, 'utf8');
    return yaml.parse(fileParts) as PactosConfig;
}
