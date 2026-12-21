---
title: In-app chat
description: Switch between conversations without losing drafts or mixing message histories.
---

Store drafts and errors by conversation ID. Derive distinct keys for
[MessageList](/components/message-list/) and [ChatInput](/components/chat-input/)
from that ID to reset their internal state when switching threads. To restore scroll position,
save `onAnchorChange` by ID and pass the saved `initialAnchor` on remount.

## Separate drafts by conversation

This example accepts two histories and a synchronous `enqueue` function
from your application. Return `true` when the queue accepts the message.
The parent updates the matching history when the queue changes.

```tsx title="Inbox.tsx"
import { useState } from 'react';
import {
  ChatContainer,
  ChatHeader,
  ChatInput,
  MessageList,
  type ChatMessage,
} from '@reglyph/chats';
import '@reglyph/chats/styles.css';

const threads = ['Orders', 'Returns'] as const;
type Thread = (typeof threads)[number];

type Props = {
  histories: Record<Thread, readonly ChatMessage[]>;
  enqueue: (thread: Thread, text: string) => boolean;
};

export function Inbox({ histories, enqueue }: Props) {
  const [active, select] = useState<Thread>('Orders');
  const [drafts, setDrafts] = useState({ Orders: '', Returns: '' });
  const [errors, setErrors] = useState({ Orders: '', Returns: '' });

  function edit(value: string) {
    setDrafts((all) => ({ ...all, [active]: value }));
    setErrors((all) => ({ ...all, [active]: '' }));
  }

  return (
    <ChatContainer aria-label="Cases" style={{ height: 480 }}>
      <ChatHeader
        heading={active}
        actions={threads.map((thread) => (
          <button
            key={thread}
            type="button"
            aria-pressed={thread === active}
            onClick={() => select(thread)}
          >
            {thread}
          </button>
        ))}
      />
      <MessageList
        key={'history-' + active}
        aria-label={active + ' history'}
        messages={histories[active]}
      />
      <ChatInput
        key={'input-' + active}
        value={drafts[active]}
        error={errors[active]}
        onValueChange={edit}
        onSend={({ text }) => {
          if (!enqueue(active, text)) {
            setErrors((all) => ({ ...all, [active]: 'Try again.' }));
            return false;
          }
          edit('');
        }}
      />
    </ChatContainer>
  );
}
```

Use stable conversation IDs as keys in a real inbox. If a delayed response
comes back for **Orders** while **Returns** is visible, apply it to the
original order history. Clear per-user data when someone signs out.

## Add a searchable inbox

Compose [ChatSidebar](/components/chat-sidebar/#keyboard-navigation),
[Search](/components/search/) and [DialogList](/components/dialog-list/).
Keep the active ID separate from the filtered list. Press **Enter** in
search to open the first match or use the arrow keys to browse results.

Try switching between drafts in the [Chats playground](/demos/playground/?view=chats)
or in the [local agent inbox](/guides/connecting-your-api/#run-the-local-demo).
