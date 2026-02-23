# PACTOS (Personal Accountability & Commitment OS)

PACTOS is a local-first, AI-free personal execution system. It passively reads your commitments from Apple Mail and Calendar on macOS, silently observes if you take action, and escalates through a series of increasingly annoying interventions if you fail to act.

## Mental Model
1. **Observe**: PACTOS uses simple keyword and regex rules (configurable via `config.yml`) to scan Apple Mail and Calendar. It matches "commitments" like ("I will send by EOD").
2. **Track**: Upon detecting a commitment, it starts a silent observation window.
3. **Verify**: It observes Apple Mail outbox and local file changes to see if you acted. If yes, it is "RESOLVED" and ignored forever.
4. **Escalate**: If you fail to act within the bounds set in `config.yml`, PACTOS climbs an escalation ladder: Notification -> WhatsApp (using Headless Browser via Playwright/Puppeteer) -> AppleScript intrusive overlay -> Shaming daily log summary.

## Prerequisites
- macOS
- Node.js >= 18
- Apple Mail and Calendar actively used

## Setup
1. Run `npm install`
2. Configure settings inside `config.yml` (add specific keywords or change delays).

## Running
Start the application manually:
\`\`\`bash
npm start
\`\`\`

On the very first run, you will see a QR code generated in the terminal for WhatsApp Web. Scan this using your WhatsApp Mobile app to authorize PACTOS to send messages.

## Auto-Start on Boot (macOS)
To run PACTOS automatically in the background on system boot:

1. Edit the provided `com.user.pactos.plist` file. Replace `/path/to/pactos` with the actual path to this repository on your machine.
2. Copy it to your LaunchAgents folder:
   \`\`\`bash
   cp com.user.pactos.plist ~/Library/LaunchAgents/
   \`\`\`
3. Load the agent:
   \`\`\`bash
   launchctl load ~/Library/LaunchAgents/com.user.pactos.plist
   \`\`\`

PACTOS will now quietly monitor your execution and hold you accountable.
