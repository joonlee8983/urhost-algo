---
name: refine-algorithm
description: Review feedback history and suggest improvements to the concierge system prompt
---

# Refine Algorithm

Analyze accumulated feedback from message generation sessions and suggest targeted edits to the concierge system prompt.

## Workflow

### Step 1: Read Feedback Log

Read `docs/feedback-log.md` for all recorded feedback entries.

### Step 2: Identify Patterns

Group feedback into categories:
- Tone issues (too formal, too casual, too long, etc.)
- Missing context (didn't anticipate a need, missed a cue)
- Rule violations (broke a principle from the system prompt)
- Style preferences (host's personal style not reflected)

### Step 3: Propose Changes

For each pattern, propose a specific edit to `prompts/concierge-system-prompt.md`:
- Quote the current section
- Explain the feedback pattern that triggered this
- Show the proposed revision
- Explain why this change addresses the feedback without breaking other principles

### Step 4: Apply with Approval

Only modify the system prompt after the user approves each change. Apply edits one at a time.
