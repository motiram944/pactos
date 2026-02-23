import { loadConfig } from './config';
import { stateManager } from './core/state';
import cron from 'node-cron';
import { EmailDetector } from './detectors/mail';
import { CalendarDetector } from './detectors/calendar';
import { MailObserver } from './observers/mailObserver';
import { DirectoryObserver } from './observers/directoryObserver';
import { ActionEvaluator } from './observers/actionEvaluator';
import { EscalationManager } from './escalations/manager';


async function main() {
    console.log('Starting PACTOS...');
    try {
        const config = loadConfig();
        console.log('Configuration loaded successfully.');
        console.log(`Tracking ${config.keywords.commitment.length} commitment keywords.`);

        // Initialize core systems
        const emailDetector = new EmailDetector(config);
        const calendarDetector = new CalendarDetector(config);

        // Observers need config potentially, or defaults
        const mailObserver = new MailObserver();
        const directoryObserver = new DirectoryObserver([]);
        const evaluator = new ActionEvaluator(mailObserver, directoryObserver);

        const escalationManager = new EscalationManager(config);

        // Core Engine Loop - Runs every 5 minutes
        cron.schedule('*/5 * * * *', async () => {
            console.log(`[${new Date().toISOString()}] Running execution cycle...`);
            await runCycle(emailDetector, calendarDetector, evaluator, escalationManager);
        });

        // Run an initial cycle on startup
        console.log('Running initial cycle...');
        await runCycle(emailDetector, calendarDetector, evaluator, escalationManager);

    } catch (err) {
        console.error('Failed to start PACTOS:', err);
        process.exit(1);
    }
}

async function runCycle(emailDetector: EmailDetector, calendarDetector: CalendarDetector, evaluator: ActionEvaluator, escalationManager: EscalationManager) {
    // 1. Run Detectors (Email, Calendar) to find new commitments
    const newEmails = await emailDetector.scan();
    const newEvents = await calendarDetector.scan();

    const allNew = [...newEmails, ...newEvents];
    for (const c of allNew) {
        if (!stateManager.get(c.id)) {
            console.log(`Detecting new commitment from ${c.source}: ${c.context}`);
            stateManager.add(c);
        }
    }

    // 2. Run Observers (Sent mail, Git, etc.) to evaluate active commitments
    const activeCommitments = stateManager.getAllActive();
    for (const c of activeCommitments) {
        const isResolved = await evaluator.evaluate(c);
        if (isResolved) {
            stateManager.update(c.id, { status: 'RESOLVED' });
        } else {
            // 3. Process Escalations for active commitments that exceed their observation window
            await escalationManager.processEscalation(c);
        }
    }

    const activeCount = stateManager.getAllActive().length;
    console.log(`Cycle complete. Currently observing ${activeCount} active commitments.`);
}

// Global error handlers
process.on('unhandledRejection', (reason, promise) => {
    console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});
process.on('uncaughtException', err => {
    console.error('Uncaught Exception:', err);
});

main();
