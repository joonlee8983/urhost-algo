# Generate Message Tool — Design Spec

## Overview

A Claude Code skill (`/generate-message`) that takes a pasted Airbnb guest conversation, runs it through the AI concierge algorithm in an isolated interactive Claude session, and produces a hospitality-grade reply. Supports natural conversational refinement, automatic acceptance detection, and algorithm improvement through a feedback loop.

## User Workflow

### Phase 1: Message Generation

1. User runs `/generate-message`
2. Skill prompts user to paste the Airbnb conversation history
3. Skill reads `prompts/concierge-system-prompt.md` and identifies all `{{template_variables}}`
4. Skill scans the pasted conversation to extract context (guest name, dates, property, etc.)
5. Skill asks user only for variables that couldn't be extracted
6. Skill assembles the full system prompt with variables filled in
7. Skill launches a fresh `claude` interactive session with the assembled system prompt
8. User converses naturally — asking "why," giving feedback, requesting changes
9. When user signals acceptance ("perfect," "looks good," "send it," etc.), the session:
   - Outputs the final message clearly formatted
   - Copies it to the user's clipboard
   - Logs the session feedback to `docs/feedback-log.md`
   - Transitions to Phase 2

### Phase 2: Algorithm Refinement

10. Within the same session, Claude reviews the feedback given during Phase 1
11. Claude proposes specific edits to `prompts/concierge-system-prompt.md` with:
    - The current text being changed (with line reference)
    - The proposed revision
    - Why this change addresses the feedback
12. User approves, rejects, or adjusts each proposed change conversationally
13. Approved changes are applied to the system prompt file
14. User signals done with refinement, session ends

## Architecture

### Components

```
skills/
  generate-message.md      # Skill definition — orchestrates the workflow

prompts/
  concierge-system-prompt.md   # The algorithm (source of truth)
  session-wrapper.md           # Wrapper prompt that instructs Claude how to
                               #   behave during the generation session
                               #   (acceptance detection, formatting, phase
                               #   transition, clipboard, logging)

docs/
  feedback-log.md              # Accumulated feedback entries
  specs/                       # Design specs (this file)
```

### Session Wrapper Prompt

The `claude` interactive session receives a composite system prompt:

1. **Session instructions** (`prompts/session-wrapper.md`): How to behave during the session — output format, acceptance detection, phase transition rules, clipboard/logging instructions
2. **Concierge algorithm** (`prompts/concierge-system-prompt.md`): The hospitality rules, with `{{vars}}` already filled in
3. **Guest conversation**: The pasted chat history, provided as the initial user message

### Context Variable Extraction

Template variables in the system prompt:
```
{{guest_name}}          {{property_name}}       {{property_location}}
{{host_name}}           {{concierge_name}}      {{check_in_date}}
{{check_out_date}}      {{check_in_time}}       {{check_out_time}}
{{num_guests}}          {{current_date}}        {{current_time}}
{{season}}              {{special_occasions}}    {{booking_platform}}
```

Extraction priority:
1. **Auto-extract from conversation**: Guest name, dates, number of guests, booking platform, special occasions
2. **Auto-fill from system**: Current date, current time, season
3. **Ask user**: Property name, property location, host name, concierge name, check-in/out times (only if not extractable)

### Acceptance Detection

The session wrapper instructs Claude to recognize acceptance signals:
- Explicit: "perfect," "send it," "looks good," "that works," "done," "use this one"
- Contextual: Any clear indication the user is satisfied with the current version

On detection, Claude:
1. Outputs the final message in a copy-ready block
2. Runs `pbcopy` to copy to clipboard (macOS)
3. Appends a feedback entry to `docs/feedback-log.md`
4. Announces the transition to refinement phase
5. Reviews the session for improvement opportunities

### Feedback Log Format

Each entry appended to `docs/feedback-log.md`:

```markdown
## Session: YYYY-MM-DD HH:MM

- **Guest**: [name]
- **Conversation type**: [pre-arrival | mid-stay | checkout | complaint | inquiry | other]
- **Versions generated**: [count]
- **Feedback summary**: [bullet list of feedback given]
- **Final message**: [the accepted message]
- **Refinements applied**: [any prompt changes made, or "none"]
```

### Isolation Guarantee

- Each `/generate-message` invocation starts a brand new `claude` session
- No `--resume` or `--continue` flags
- Session state dies when the user finishes
- No cross-session memory bleed

## Future Enhancements

- **Bookmarklet**: Browser script to cleanly export Airbnb conversations to clipboard
- **Batch testing**: Run multiple saved conversations through the algorithm and compare outputs
- **A/B testing**: Run same conversation against two prompt versions and compare
- **Property profiles**: Saved context for each property so vars auto-fill
