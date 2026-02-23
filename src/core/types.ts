export type CommitmentStatus = 'OBSERVING' | 'RESOLVED' | 'ESCALATED';

export interface EscalationRecord {
    level: number;
    timestamp: number;
    method: string;
}

export interface Commitment {
    id: string; // hash of source+text
    source: 'email' | 'calendar';
    text: string;
    detectedAt: number;
    deadline?: number;
    status: CommitmentStatus;
    escalations: EscalationRecord[];
    sender?: string;
    context?: string; // subject line, event name
}
