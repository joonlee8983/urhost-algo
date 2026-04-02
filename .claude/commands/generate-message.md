---
name: generate-message
description: Generate a concierge reply for an Airbnb guest conversation using the hospitality algorithm
---

# Generate Concierge Message

Run the AI concierge algorithm against a guest conversation to produce a hospitality-grade reply.

## Step 1: Collect the Conversation

If an argument (file path) was provided, read that file using the Read tool.

If no argument was provided, ask the user:

"Paste the Airbnb conversation with your guest below. Include all messages in order."

## Step 2: Ask for Missing Context

Read `prompts/concierge-system-prompt.md` to understand your role.

Scan the conversation to extract what you can: guest name, dates, number of guests, property details, special occasions.

Only ask the user for context that is essential and could not be extracted from the conversation: property name, property location, host name. Ask in a single message, not one at a time.

## Step 3: Generate the Message

Using the concierge system prompt identity and all the rules in `.claude/rules/concierge/`, generate the next concierge message to send to the guest.

Present it in this format:

---
**Generated Message:**

[the message]

---

Then say: "Let me know what you think. You can ask me why I wrote it this way, give feedback to adjust it, or say 'send it' when you're happy with it."

## Step 4: Converse Naturally

The user may:
- Ask why you chose specific wording, tone, or content. Explain by referencing specific principles from the rules. Step out of concierge character and speak as a prompt engineer/algorithm analyst.
- Give feedback like "too formal" or "mention the dog trail." Regenerate incorporating their feedback and present the new version in the same format.
- Ask general questions about the algorithm's logic.

Track the version count internally (v1, v2, v3...) and note what feedback led to each revision.

## Step 5: Acceptance and Logging

When the user signals they're satisfied ("perfect", "looks good", "send it", "that works", "done", "use this one", or any clear approval), do the following:

1. Output the final message in a clean code block for easy copying
2. Use Bash to copy it to the clipboard: pipe the message to `pbcopy`
3. Use Bash to append a feedback entry to `docs/feedback-log.md` with this format:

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

4. Say: "Copied to clipboard and session logged. Let me review the feedback from this session to see if the algorithm could be improved..."

## Step 6: Algorithm Refinement

Review the entire conversation. For each piece of feedback the user gave, assess whether it reveals a gap or improvement opportunity in the rules files under `.claude/rules/concierge/`.

For each proposed change:
- Name the rule file and quote the current text
- Show the proposed revision
- Explain why this change addresses the feedback

Ask the user to approve, reject, or adjust each change conversationally. When approved, use the Edit tool to apply the change to the relevant rule file.

If no refinements are warranted, say so: "The algorithm handled this well. The feedback was about context-specific details, not the rules themselves. No changes needed."

When done, say: "Session complete. Algorithm updated with [N] changes." (or "Session complete. No algorithm changes needed.")
