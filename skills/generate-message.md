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
