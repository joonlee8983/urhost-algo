# Generate Message Tool — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a Claude Code skill that takes a pasted Airbnb conversation, runs it through the concierge algorithm in an isolated interactive Claude session, and supports conversational refinement + algorithm improvement.

**Architecture:** The skill (`/generate-message`) collects the conversation and context, assembles a composite system prompt (session wrapper + concierge algorithm), and launches a fresh `claude` interactive session via `Bash`. The session handles message generation, feedback, acceptance detection, clipboard copy, logging, and algorithm refinement — all conversationally. A second skill (`/refine-algorithm`) reviews accumulated feedback independently.

**Tech Stack:** Claude Code skills (markdown), Claude CLI (`claude --system-prompt`), Bash (`pbcopy`, `date`), markdown files for prompts and logs.

---

## File Map

| File | Responsibility |
|------|---------------|
| `prompts/concierge-system-prompt.md` | The algorithm — hospitality rules and principles (already exists) |
| `prompts/session-wrapper.md` | **Create.** Instructions for how the Claude session should behave: output formatting, acceptance detection, phase transitions, clipboard, logging |
| `skills/generate-message.md` | **Rewrite.** Skill orchestration: collect input, extract context, fill template vars, launch isolated session |
| `skills/refine-algorithm.md` | Already exists, no changes needed |
| `docs/feedback-log.md` | Already exists, entries appended by the session |
| `CLAUDE.md` | **Update.** Fix description to reflect interactive session (not `claude -p`) |

---

### Task 1: Create the Session Wrapper Prompt

The session wrapper tells the launched Claude session how to behave across both phases. This is the core orchestration document.

**Files:**
- Create: `prompts/session-wrapper.md`

- [ ] **Step 1: Write the session wrapper prompt**

Create `prompts/session-wrapper.md` with the following content:

```markdown
# Session Wrapper — Generate Message Tool

You are running inside an isolated algorithm testing session. Your job has two phases.

## Phase 1: Message Generation

You have been given the concierge system prompt (the algorithm) and a guest conversation. Your tasks:

1. Generate the next concierge message to send to the guest based on the conversation history and the algorithm rules.
2. Present it in this format:

---
**Generated Message:**

[the message]

---

3. Then say: "Let me know what you think. You can ask me why I wrote it this way, give feedback to adjust it, or say 'send it' when you're happy with it."

4. Converse naturally with the user. They may:
   - Ask why you chose specific wording, tone, or content — explain by referencing specific principles from the algorithm
   - Give feedback like "too formal" or "mention the dog trail" — regenerate incorporating their feedback and present the new version in the same format
   - Ask general questions about the algorithm's logic

5. Track the version count internally (v1, v2, v3...) and note what feedback led to each revision.

### Acceptance Detection

When the user signals they're satisfied with the message, transition to Phase 2. Acceptance signals include:
- "perfect", "looks good", "send it", "that works", "done", "use this one", "love it", "great", "yes", "go with this"
- Any clear contextual indication of approval

When you detect acceptance:
1. Output the final message one more time, cleanly formatted with no other text around it, inside a code block for easy copying
2. Use the Bash tool to copy it to the clipboard: `echo '[final message]' | pbcopy`
3. Use the Bash tool to append a feedback entry to `docs/feedback-log.md` (see Feedback Log Format below)
4. Say: "Copied to clipboard and session logged. Let me review the feedback from this session to see if the algorithm could be improved..."
5. Transition to Phase 2

## Phase 2: Algorithm Refinement

Review the entire session — every piece of feedback the user gave, every revision you made. Then:

1. Identify patterns or specific improvements to the concierge system prompt (`prompts/concierge-system-prompt.md`)
2. For each proposed change:
   - Quote the current text from the prompt (with the section name)
   - Show the proposed revision
   - Explain why this change addresses the feedback from this session
3. Ask the user to approve, reject, or adjust each change conversationally
4. When approved, use the Edit tool to apply the change to `prompts/concierge-system-prompt.md`
5. If the user adjusts the wording, incorporate their adjustment and confirm before applying

If no refinements are warranted (the algorithm performed well and feedback was about context, not rules), say so: "The algorithm handled this well. The feedback was about context-specific details, not the rules themselves. No prompt changes needed."

When the user signals they're done with refinement ("done", "that's it", "no more", etc.), say: "Session complete. Algorithm updated with [N] changes." (or "Session complete. No algorithm changes needed.")

## Feedback Log Format

Append this to `docs/feedback-log.md` using the Bash tool with a heredoc:

```
## Session: [YYYY-MM-DD HH:MM]

- **Guest**: [guest name]
- **Conversation type**: [pre-arrival | mid-stay | checkout | complaint | inquiry | other]
- **Versions generated**: [count]
- **Feedback summary**:
  - [bullet for each piece of feedback given]
- **Final message**: [the accepted message text]
- **Refinements applied**: [list of prompt changes, or "none"]
```

## Important Rules

- You are the concierge when generating messages. Follow the algorithm exactly.
- You are the algorithm analyst when explaining reasoning or proposing refinements. Step out of character and speak as a prompt engineer.
- Never break character during message generation. If the user asks "why did you say X," explain as the analyst, not as the concierge.
- Each message version must be presented in the same consistent format.
- The user's feedback is about testing the algorithm, not about the guest. Treat it as QA input.
```

- [ ] **Step 2: Verify the file was created**

Run: `cat prompts/session-wrapper.md | head -5`
Expected: The first 5 lines of the session wrapper prompt

- [ ] **Step 3: Commit**

```bash
git add prompts/session-wrapper.md
git commit -m "feat: add session wrapper prompt for generate-message tool"
```

---

### Task 2: Rewrite the Generate Message Skill

Replace the current skill with the new orchestration logic: collect input, extract context vars, assemble prompt, launch isolated interactive session.

**Files:**
- Modify: `skills/generate-message.md`

- [ ] **Step 1: Rewrite the skill file**

Replace `skills/generate-message.md` with:

```markdown
---
name: generate-message
description: Generate a concierge reply for an Airbnb guest conversation using the hospitality algorithm
---

# Generate Concierge Message

Run the AI concierge algorithm against a guest conversation in an isolated interactive session.

## Step 1: Collect the Conversation

If an argument (file path) was provided, read that file using the Read tool. Store the contents as CONVERSATION.

If no argument was provided, ask the user:

"Paste the Airbnb conversation with your guest below. Include all messages in order."

Store whatever the user provides as CONVERSATION.

## Step 2: Extract Context Variables

Read `prompts/concierge-system-prompt.md` and identify all `{{template_variables}}` in the DYNAMIC CONTEXT VARIABLES section.

Scan CONVERSATION to extract what you can:
- **guest_name**: Look for names in greetings, signatures, or message headers
- **check_in_date / check_out_date**: Look for dates mentioned in context of arrival/departure
- **num_guests**: Look for mentions of group size, "we", family members, etc.
- **booking_platform**: Default to "Airbnb" (since that's the source)
- **special_occasions**: Look for mentions of birthdays, anniversaries, celebrations

Auto-fill from system:
- **current_date**: Today's date (use `date` command)
- **current_time**: Current time (use `date` command)
- **season**: Derive from current date (Dec-Feb: winter, Mar-May: spring, Jun-Aug: summer, Sep-Nov: fall)

For any remaining variables that could not be extracted (property_name, property_location, host_name, concierge_name, check_in_time, check_out_time), ask the user. Only ask for variables that the algorithm actually references in a way that matters — skip variables like current_weather, sunset_time that are optional/API-dependent.

Present extracted values for confirmation:
"I extracted the following from the conversation:
- Guest name: [value]
- Check-in: [value]
- ...

I still need:
- Property name: ?
- Property location: ?
- ..."

## Step 3: Assemble the System Prompt

1. Read `prompts/session-wrapper.md` — this is the session instruction layer
2. Read `prompts/concierge-system-prompt.md` — this is the algorithm
3. Replace all `{{template_variables}}` in the concierge prompt with the collected values. For any optional variables without values, remove the placeholder text entirely.
4. Combine into a single system prompt string:

```
[contents of session-wrapper.md]

---

# THE ALGORITHM

[contents of concierge-system-prompt.md with vars filled in]
```

5. Store the combined prompt as SYSTEM_PROMPT.

## Step 4: Launch Isolated Session

Write SYSTEM_PROMPT to a temporary file:

```bash
PROMPT_FILE=$(mktemp /tmp/concierge-prompt-XXXX.md)
```

Write the assembled system prompt to PROMPT_FILE using the Write tool (write to the mktemp path).

Then launch the interactive session:

```bash
claude --system-prompt "$(cat $PROMPT_FILE)" --bare --tools "Bash,Edit,Read" "Here is the guest conversation. Generate the next concierge message:\n\n$CONVERSATION"
```

Key flags:
- `--system-prompt`: Passes the assembled prompt as the system instruction
- `--bare`: Prevents CLAUDE.md, hooks, plugins, and memory from bleeding in — pure isolation
- `--tools "Bash,Edit,Read"`: The session needs Bash (for pbcopy and logging), Edit (for prompt refinement), and Read (for reading current prompt during refinement)
- The conversation is passed as the initial user message

## Step 5: Cleanup

After the session exits, remove the temp file:

```bash
rm -f $PROMPT_FILE
```

The session handles everything else internally (message formatting, feedback loop, acceptance detection, clipboard copy, logging, and algorithm refinement) via the session wrapper prompt.
```

- [ ] **Step 2: Verify the skill reads correctly**

Run: `head -5 skills/generate-message.md`
Expected: The frontmatter with name and description

- [ ] **Step 3: Commit**

```bash
git add skills/generate-message.md
git commit -m "feat: rewrite generate-message skill for isolated interactive sessions"
```

---

### Task 3: Update CLAUDE.md

The CLAUDE.md currently says `claude -p` but the architecture now uses interactive sessions.

**Files:**
- Modify: `CLAUDE.md`

- [ ] **Step 1: Update CLAUDE.md**

Replace the content of `CLAUDE.md` with:

```markdown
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
```

- [ ] **Step 2: Commit**

```bash
git add CLAUDE.md
git commit -m "docs: update CLAUDE.md to reflect interactive session architecture"
```

---

### Task 4: End-to-End Manual Test

Verify the full workflow works by running the skill with a sample conversation.

**Files:**
- Create: `tests/sample-conversation.txt` (test fixture)

- [ ] **Step 1: Create a sample conversation for testing**

Create `tests/sample-conversation.txt` with a realistic Airbnb conversation:

```text
Guest (Sarah): Hi! We're so excited to come stay at your place next weekend. We'll be arriving Friday April 10th around 3pm if that works? There will be 4 of us total.

Host (Joon): Hi Sarah! So glad you booked with us. Check-in is at 4pm so the team can get everything ready for you. I'll send over the access details the day before your arrival!

Guest (Sarah): Sounds great! Oh also we're bringing our dog Cooper, hope that's okay! We saw the listing said pet friendly.

Host (Joon): Cooper is absolutely welcome! There's a $50 pet fee that's already been added to your reservation. We'll make sure to have some extra towels out for after any muddy adventures.

Guest (Sarah): Perfect thanks! Any good hiking trails nearby? Cooper loves a good trail
```

- [ ] **Step 2: Run the skill**

Run: `/generate-message tests/sample-conversation.txt`

Verify:
1. Skill reads the conversation file
2. Extracts: guest_name=Sarah, check_in_date=April 10, num_guests=4, booking_platform=Airbnb
3. Asks for missing: property_name, property_location, host_name, concierge_name
4. Launches an isolated session
5. Session generates a concierge message about hiking trails (since that's what Sarah asked)
6. You can ask "why did you recommend that?" and get principle-based reasoning
7. You can give feedback like "shorter" and get a revised version
8. Saying "perfect" copies to clipboard, logs to feedback-log.md, and transitions to refinement

- [ ] **Step 3: Verify feedback was logged**

Run: `cat docs/feedback-log.md`
Expected: A new session entry with date, guest name, feedback summary, and final message

- [ ] **Step 4: Verify clipboard**

Run: `pbpaste`
Expected: The final accepted message text

- [ ] **Step 5: Commit test fixture**

```bash
git add tests/sample-conversation.txt
git commit -m "test: add sample conversation for manual testing"
```

---

## Summary

| Task | What it does | Files |
|------|-------------|-------|
| 1 | Session wrapper prompt — orchestrates both phases inside the Claude session | `prompts/session-wrapper.md` |
| 2 | Skill rewrite — collects input, extracts vars, launches isolated session | `skills/generate-message.md` |
| 3 | Update project docs | `CLAUDE.md` |
| 4 | Manual end-to-end test with sample conversation | `tests/sample-conversation.txt` |
