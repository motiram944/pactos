import fs from 'fs';
import path from 'path';
import { Commitment } from './types';

const dbPath = path.resolve(process.cwd(), 'data', 'commitments.json');

export class StateManager {
    private commitments: Map<string, Commitment> = new Map();

    constructor() {
        this.init();
    }

    private init() {
        const dataDir = path.dirname(dbPath);
        if (!fs.existsSync(dataDir)) {
            fs.mkdirSync(dataDir, { recursive: true });
        }

        if (fs.existsSync(dbPath)) {
            try {
                const raw = fs.readFileSync(dbPath, 'utf8');
                const parsed: Commitment[] = JSON.parse(raw);
                for (const c of parsed) {
                    this.commitments.set(c.id, c);
                }
            } catch (err) {
                console.error('Failed to load local DB:', err);
            }
        }
    }

    private save() {
        const arr = Array.from(this.commitments.values());
        fs.writeFileSync(dbPath, JSON.stringify(arr, null, 2), 'utf8');
    }

    public get(id: string): Commitment | undefined {
        return this.commitments.get(id);
    }

    public getAllActive(): Commitment[] {
        return Array.from(this.commitments.values()).filter(c => c.status === 'OBSERVING');
    }

    public add(commitment: Commitment) {
        if (!this.commitments.has(commitment.id)) {
            this.commitments.set(commitment.id, commitment);
            this.save();
        }
    }

    public update(id: string, updates: Partial<Commitment>) {
        const existing = this.commitments.get(id);
        if (existing) {
            Object.assign(existing, updates);
            this.commitments.set(id, existing);
            this.save();
        }
    }
}

export const stateManager = new StateManager();
