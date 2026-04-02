# urhost-algo

AI Concierge message generation algorithm for Airbnb hosting. Tests and refines a hospitality messaging algorithm based on Ritz-Carlton Gold Standards + Unreasonable Hospitality principles.

## What This Project Does

Takes pasted Airbnb guest conversations, runs them through the concierge algorithm in an isolated interactive Claude session, and produces a suggested reply. Supports natural conversational refinement (ask why, give feedback, regenerate) and automatic algorithm improvement based on session feedback.

## Architecture

- **`prompts/`** - System prompts: the concierge algorithm and the session wrapper
- **`skills/`** - Claude Code skills for running and refining the algorithm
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

## Key Rules

- Each `/generate-message` invocation launches a fresh, isolated `claude` session with `--bare` flag
- No memory, hooks, or plugins bleed between sessions
- The concierge prompt in `prompts/concierge-system-prompt.md` is the source of truth for the algorithm
- Template variables are extracted from the conversation or asked from the user before each run
- Feedback from each session is logged to `docs/feedback-log.md`
- Algorithm refinements are proposed conversationally and require user approval before applying
