# urhost-algo

AI Concierge message generation algorithm for Airbnb hosting. Tests and refines a hospitality messaging algorithm based on Ritz-Carlton Gold Standards + Unreasonable Hospitality principles.

## What This Project Does

Takes pasted Airbnb guest conversations, runs them through the concierge algorithm, and produces a suggested reply. Supports natural conversational refinement (ask why, give feedback, regenerate) and automatic algorithm improvement based on session feedback.

## Architecture

- **`prompts/concierge-system-prompt.md`** - Concierge identity and core philosophy
- **`.claude/rules/concierge/`** - Operational rules (voice, principles, escalation, etc.) — auto-loaded by Claude Code
- **`.claude/commands/`** - Slash commands (`/generate-message`, `/refine-algorithm`)
- **`scripts/`** - Browser console scripts (Airbnb conversation extractor)
- **`docs/`** - Feedback log, design specs, and plans

## How to Run

```bash
# Generate a message (paste conversation interactively)
/generate-message

# Generate from a saved conversation file
/generate-message path/to/conversation.txt

# Review feedback and improve the algorithm
/refine-algorithm
```

## Extracting Conversations from Airbnb

1. Open a conversation at `airbnb.com/hosting/messages/<id>`
2. Open browser console (Cmd+Option+J)
3. Paste contents of `scripts/airbnb-extract.js` and hit Enter
4. Enter your host name when prompted
5. Conversation is copied to clipboard

## Key Rules

- The concierge prompt in `prompts/concierge-system-prompt.md` defines the identity
- Operational rules in `.claude/rules/concierge/` are auto-loaded and define behavior
- `/generate-message` runs in the current session — no subprocess, no isolation needed
- Feedback from each session is logged to `docs/feedback-log.md`
- Algorithm refinements edit the rule files and require user approval
