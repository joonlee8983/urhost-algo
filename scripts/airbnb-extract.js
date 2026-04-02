(() => {
  const container = document.querySelector('[data-testid="message-thread-item-list-container"]');
  if (!container) {
    console.error('Could not find message container. Make sure you\'re on an Airbnb messaging thread page.');
    return;
  }

  const hostName = prompt('Your name as it appears in messages:');
  if (!hostName) {
    console.log('Cancelled.');
    return;
  }

  const messageElements = container.querySelectorAll('[role="group"]');
  if (messageElements.length === 0) {
    console.error('No messages found in the conversation.');
    return;
  }

  const messages = [];

  messageElements.forEach((el) => {
    const label = el.getAttribute('aria-label') || '';

    if (label === 'Start of Conversation' || label.startsWith('Airbnb service says')) {
      return;
    }

    const sentIndex = label.indexOf(' sent ');
    if (sentIndex === -1) {
      return;
    }

    const senderName = label.substring(0, sentIndex);
    const role = senderName.toLowerCase().includes(hostName.toLowerCase()) ? 'Host' : 'Guest';

    const contentWrapper = el.querySelector('[data-name="message-content-wrapper"]');
    if (!contentWrapper) {
      console.warn('Skipped message with no content wrapper');
      return;
    }

    const text = contentWrapper.innerText.trim();
    if (text) {
      messages.push(`${role} (${senderName}): ${text}`);
    }
  });

  if (messages.length === 0) {
    console.error('No messages could be extracted.');
    return;
  }

  const transcript = messages.join('\n\n');

  navigator.clipboard.writeText(transcript).then(() => {
    console.log(`Copied ${messages.length} messages to clipboard`);
  }).catch(() => {
    console.log('Clipboard API blocked. Full transcript below:\n\n' + transcript);
  });
})();
