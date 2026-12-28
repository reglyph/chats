---
title: In-app chat
description: Switch between conversations without losing drafts or mixing message histories.
---

Set `conversationId={activeId}` on [ChatContainer](/components/chat-container/).
Changing it resets local replies, files, text and history state together.
A React key on the whole panel also works. To retain text across visits, store
controlled drafts and errors by conversation ID. To restore scroll position,
save `onAnchorChange` by ID and pass the saved `initialAnchor` on remount.

## Separate drafts by conversation

This example accepts two histories and a synchronous `enqueue` function
from your application. Return `true` when the queue accepts the message.
The parent updates the matching history when the queue changes.
Keep the switcher outside `ChatContainer` so that changing `conversationId`
leaves keyboard focus on the selected button.

```tsx title="Inbox.tsx"
import { useState } from 'react';
import {
  ChatContainer,
  ChatHeader,
  ChatInput,
  MessageList,
  type ChatMessage,
  type SendPayload,
} from '@reglyph/chats';
import '@reglyph/chats/styles.css';

const threads = ['Orders', 'Returns'] as const;
type Thread = (typeof threads)[number];

type Props = {
  histories: Record<Thread, readonly ChatMessage[]>;
  enqueue: (thread: Thread, draft: SendPayload) => boolean;
};

export function Inbox({ histories, enqueue }: Props) {
  const [active, select] = useState<Thread>('Orders');
  const { value, error, edit, sendMessage } = useThreadDrafts(active, enqueue);

  return (
    <>
      <ThreadTabs active={active} select={select} />
      <ChatContainer aria-label={active} height={480} conversationId={active}>
        <ChatHeader heading={active} />
        <MessageList
          aria-label={active + ' history'}
          messages={histories[active]}
        />
        <ChatInput
          value={value}
          error={error}
          onValueChange={edit}
          onSend={sendMessage}
        />
      </ChatContainer>
    </>
  );
}

function useThreadDrafts(active: Thread, enqueue: Props['enqueue']) {
  const [drafts, setDrafts] = useState({ Orders: '', Returns: '' });
  const [errors, setErrors] = useState({ Orders: '', Returns: '' });

  function edit(value: string) {
    setDrafts((all) => ({ ...all, [active]: value }));
    setErrors((all) => ({ ...all, [active]: '' }));
  }

  function sendMessage(draft: SendPayload) {
    if (!enqueue(active, draft)) {
      setErrors((all) => ({ ...all, [active]: 'Try again.' }));
      return false;
    }

    edit('');
    return true;
  }

  return { value: drafts[active], error: errors[active], edit, sendMessage };
}

type TabProps = { active: Thread; select: (thread: Thread) => void };

function ThreadTabs({ active, select }: TabProps) {
  function renderTab(thread: Thread) {
    function activate() {
      select(thread);
    }

    return (
      <button
        key={thread}
        type="button"
        aria-pressed={thread === active}
        onClick={activate}
      >
        {thread}
      </button>
    );
  }

  const tabs = threads.map(renderTab);
  return (
    <div role="group" aria-label="Cases">
      {tabs}
    </div>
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

In the [Chats playground](/demos/playground/?view=chats), type a draft,
select another contact and return to check that each chat keeps its own
text. To test delivery between two roles in a single conversation, run
the [local demo](/guides/connecting-your-api/#run-the-local-demo).
