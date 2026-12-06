# ChatInput

`ChatInput` is a controlled textarea with a send button. Keep the draft in your application and clear it when your queue accepts the message. A rejected send leaves the text available for editing.

```tsx
import { useState } from 'react';
import { ChatInput, type SendPayload } from '@reglyph/chats';
import '@reglyph/chats/styles.css';

type Props = { commit: (payload: SendPayload) => boolean };

export function Composer({ commit }: Props) {
  const [text, setText] = useState('');
  const [error, setError] = useState('');

  return (
    <ChatInput
      value={text}
      error={error}
      onValueChange={setText}
      onSend={(payload) => {
        if (commit(payload)) {
          setText('');
          setError('');
        } else {
          setError('Could not queue this message. Try again.');
        }
      }}
    />
  );
}
```

## Input and keyboard behavior

- `onValueChange(text)` receives each edit. `onSend({ text })` preserves line breaks and surrounding spaces.
- Enter sends. Shift+Enter inserts a line break. Confirming an IME composition, holding Enter or double-clicking the send button never triggers an extra send.
- Blank, disabled and read-only drafts cannot be sent. The button uses `type="button"` so it can sit inside a host form. Sending returns focus to the textarea.
- `error` displays an alert, marks the field invalid and preserves any existing `aria-describedby` references.
- The ref, `className`, `style` and native textarea attributes apply to the field. Call `preventDefault()` in `onChange` or `onKeyDown` to cancel the corresponding built-in action.

## Replace the send button

Use `aria-label`, `placeholder` and `sendLabel` to localize the default labels “Message”, “Type a message…” and “Send”. Return `defaultNode` to keep the paper plane. Spread `buttonProps` on a replacement button to retain its ref, accessible name, type, disabled state, styles and click handler.

```tsx
<ChatInput
  value={text}
  onValueChange={setText}
  onSend={handleSend}
  aria-label="Your message"
  placeholder="Write a reply…"
  sendLabel="Send reply"
  renderSendButton={({ buttonProps }) => (
    <button {...buttonProps}>{buttonProps['aria-label']}</button>
  )}
/>
```

Set `--rg-accent`, `--rg-on-accent`, `--rg-radius-input` and `--rg-icon-size` on a parent to customize a single composer.
