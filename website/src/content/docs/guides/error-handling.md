---
title: Error handling
description: Keep rejected drafts editable and recover failed or unconfirmed sends without duplicating a message.
---

A failure before your queue accepts a draft belongs on the composer.
After acceptance, keep the error on the outgoing row. Someone may already
be typing the next message.

## Keep rejected drafts editable

Return `false` from `onSend` when your queue rejects a message. Pass an
`error` to [ChatInput](/components/chat-input/). The composer keeps its draft
and calls `onValueChange` when the user edits it.

```tsx title="Composer.tsx"
import { useState } from 'react';
import { ChatInput, type SendPayload } from '@reglyph/chats';

type Props = { commit: (payload: SendPayload) => boolean };

export function Composer({ commit }: Props) {
  const { error, clearError, sendMessage } = useMessageQueue(commit);

  return (
    <ChatInput error={error} onValueChange={clearError} onSend={sendMessage} />
  );
}

function useMessageQueue(commit: Props['commit']) {
  const [error, setError] = useState('');

  function clearError() {
    setError('');
  }

  function sendMessage(payload: SendPayload) {
    if (!commit(payload)) {
      setError('Could not queue this message. Try again.');
      return false;
    }

    clearError();
    return true;
  }

  return { error, clearError, sendMessage };
}
```

For an async queue, return a Promise. The composer stays read-only until
it settles. Resolving to `false` preserves the selection. Rejecting the
Promise also shows `labels.sendFailed`.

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

After [setting up the local demo](/guides/connecting-your-api/#run-the-local-demo),
run the recovery test from the repository root. It opens Chromium and starts
its own server on an available port.

```sh
npm exec -- playwright install chromium
npm --prefix examples/tanstack-ws test
```

The [test](https://github.com/reglyph/chats/blob/master/examples/tanstack-ws/test.mjs)
first simulates a history outage on an open WebSocket and checks that
**Retry** restores the history. It then drops a WebSocket receipt after
the server saves a message. The matching
broadcast confirms the write. It then drops both frames. The customer retains
the draft and quote until a retry with the same operation key returns the
original receipt. A later intentional send with identical text gets a new key.

The HTTP quick start demonstrates a confirmed rejection. For an uncertain
write, check history or use a server-side idempotency key before retrying.
