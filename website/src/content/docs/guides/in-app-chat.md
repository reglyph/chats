---
title: In-app chat
description: Switch between conversations without losing drafts or mixing message histories.
---

Suppose a customer has two open cases. They start typing about a return,
switch to an order, then come back. Keep the two drafts in the parent and
give each conversation its own [MessageList](/components/message-list/) key.
To restore the reading position too, save `onAnchorChange` values by
conversation ID and pass the saved `initialAnchor` on the next mount.

For a searchable inbox, compose [ChatSidebar](/components/chat-sidebar/),
[Search](/components/search/) and [DialogList](/components/dialog-list/).
Keep the active ID in the host so filtering a card out preserves its draft.

In the sidebar, Tab enters search and skips the individual conversations.
Type a name and press Enter to open the first match, or use ↑ and ↓ to
browse the results. Escape returns to the query. When the inbox replaces
the thread on a narrow screen, restore focus to search on Back.

In the [Chats playground](/demos/playground/?view=chats),
Tab also jumps from a clicked, empty composer to the visible inbox search.
This shortcut is local to the example. Keyboard navigation through the
composer can continue to the rest of the page.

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
        key={active}
        aria-label={active + ' history'}
        messages={histories[active]}
      />
      <ChatInput
        value={drafts[active]}
        error={errors[active]}
        onValueChange={edit}
        onSend={({ text }) => {
          if (enqueue(active, text)) edit('');
          else setErrors((all) => ({ ...all, [active]: 'Try again.' }));
        }}
      />
    </ChatContainer>
  );
}
```

Use stable conversation IDs as keys in a real inbox. If a delayed response
comes back for **Orders** while **Returns** is visible, apply it to the
original order history. Clear per-user data when someone signs out.

## Try it with two conversations

Start the [local HTTP demo](/guides/connecting-your-api/#run-the-local-demo)
and select **Open as agent**. Type a draft in **Alex**, switch
to **Guest** and type a second draft. Switch back to
check that the first one is still there.

The repository's `examples/playground/HttpDemo.tsx` uses
`integration/reference/client.ts` to keep a separate draft, history and
pagination cursor for each conversation.
