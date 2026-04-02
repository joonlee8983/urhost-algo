# Airbnb Conversation Extractor — Design Spec

## Overview

A JavaScript snippet to run in the browser console on an Airbnb messaging thread page. Extracts all messages from the conversation, formats them as a clean transcript, and copies to clipboard for use with `/generate-message`.

## User Workflow

1. Open an Airbnb conversation at `airbnb.com/hosting/messages/<id>`
2. Open browser developer console (Cmd+Option+J)
3. Paste the script and press Enter
4. A prompt asks: "Your name as it appears in messages:"
5. Script extracts all messages, formats them, copies to clipboard
6. Console logs: "Copied X messages to clipboard"
7. User runs `/generate-message` and pastes the conversation

## DOM Structure

Based on inspection of Airbnb's messaging page:

- **Container**: `[data-testid="message-thread-item-list-container"]`
- **Messages**: Child elements with `role="group"` inside the container
- **Sender**: Extracted from `aria-label` attribute. Format is `"[Name] sent [message preview]"`. System messages use `"Airbnb service says [message]"`.
- **Message content**: `[data-name="message-content-wrapper"]` inside each message element. Use `innerText` for the full formatted text with line breaks.
- **Skip**: Elements with `aria-label="Start of Conversation"` and system messages ("Airbnb service says")

## Extraction Logic

```
1. Find container: document.querySelector('[data-testid="message-thread-item-list-container"]')
2. Find messages: container.querySelectorAll('[role="group"]')
3. For each message:
   a. Read aria-label
   b. Skip if aria-label is "Start of Conversation" or starts with "Airbnb service says"
   c. Extract sender name: split aria-label on " sent " and take the first part
   d. Determine role: if sender matches host name (from prompt) → "Host", otherwise → "Guest"
   e. Get message text: element.querySelector('[data-name="message-content-wrapper"]').innerText
   f. Format: "Role (Name): message text"
4. Join all formatted messages with double newline separator
5. Copy to clipboard: navigator.clipboard.writeText(result)
6. Log count to console
```

## Output Format

```
Host (Joon): Thanks for booking a stay at Rockbound Ridge, Roger! Your reservation starting on Apr 06 2026 with 4 people is confirmed!
Please confirm that you've entered the correct number of guests.
Lastly, please remember check-in is at 4 pm and check-out is at 11 am.

Guest (Jami): Thank you! My family and I are looking forward to it. There are 4 guests total, my husband and I with our two boys, age 17 and 13.
```

Each message block is separated by a blank line. Multi-line messages preserve their internal line breaks from `innerText`.

## File

- `scripts/airbnb-extract.js` — the complete script to paste into the console

## Edge Cases

- **No container found**: Log error "Could not find message container. Make sure you're on an Airbnb messaging thread page."
- **No messages found**: Log error "No messages found in the conversation."
- **Missing content wrapper**: Skip that message, log warning "Skipped message with no content wrapper"
- **Clipboard API blocked**: Fall back to logging the full transcript to console so user can copy manually

## Future Enhancements

- Extract reservation metadata (guest count, dates, location) from the page
- Convert to a bookmarklet for one-click use
- Auto-detect host name from the page instead of prompting
