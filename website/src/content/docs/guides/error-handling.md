---
title: Error handling
description: Keep rejected drafts editable and recover failed or unconfirmed sends without duplicating a message.
---

A failure before your queue accepts a draft belongs on the composer.
After acceptance, keep the error on the outgoing row. Someone may already
be typing the next message.

## Keep rejected drafts editable

This example takes a synchronous `commit` function from your app.
Return `false` if the queue cannot accept the message. [ChatInput](/components/chat-input/)
displays the error and keeps the original text available for editing.

```tsx
import { useState } from 'react';
import { ChatInput, type SendPayload } from '@reglyph/chats';

type Props = { commit: (payload: SendPayload) => boolean };

export function Composer({ commit }: Props) {
  const [text, setText] = useState('');
  const [error, setError] = useState('');

  return (
    <ChatInput
      value={text}
      error={error}
      onValueChange={(value) => {
        setText(value);
        setError('');
      }}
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

In the [playground](/playground/), open **…** in the chat header, enable
**Reject next message** and select **Done**. Send a draft twice to see it
survive the first attempt and clear on the second.

## Recover a queued message

Keep the original request key and payload with the outgoing row. Assign
`delivery` according to the outcome.

| Outcome                                                          | Delivery  | What to offer                                                            |
| ---------------------------------------------------------------- | --------- | ------------------------------------------------------------------------ |
| The request is in flight                                         | `sending` | Wait for a response or event                                             |
| The service rejected the write and permits another attempt       | `failed`  | Supply `onRetry` and reuse the original key and payload                  |
| A response was lost and the service guarantees idempotent writes | `unknown` | Set `retryable: true` and supply `onRetry` with the same key and payload |
| The failure is permanent                                         | `failed`  | Set `retryable: false`                                                   |
| The service may have saved a non-idempotent request              | `unknown` | Supply `onCheckHistory` to look for confirmation without resending       |

Both callbacks receive the stable row ID. Keep the row in place when a
response arrives and update its status to `sent`, `delivered` or `seen`.

## Simulate a lost confirmation

1. Start the [local HTTP demo](/guides/connecting-your-api/#run-the-local-demo).
   Enable **Pause polling** and set **Next send** to **Drop after saving**.
2. Send a message, type a new draft and select **Retry**. Resume polling.
   The server recognizes the original request key, so each viewer sees
   one copy and your next draft stays intact.
3. Turn off **Idempotent sends**. This starts a new session and clears
   drafts. Pause polling, select **Drop after saving** again and send a
   fresh message.
4. This time the row shows **Confirmation pending**. Select **Check history**
   to find the saved record. Reposting could create a second copy.
