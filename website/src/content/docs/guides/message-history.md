---
title: Message history
description: Prepend older messages, apply new revisions, and decide when to mark a conversation read.
---

[MessageList](/components/message-list/) takes an ordered array of
`ChatMessage` values. Give each row a unique string `id` and an ISO
`createdAt` value with a time zone. Keep the same ID when the server
confirms an outgoing message, even if it assigns a separate database ID.

## Choose a time zone

Set `timeZone` on [ChatContainer](/components/chat-container/#time-zone-and-message-display)
or share it across conversations with `ChatProvider`. The browser's zone is
the default. The example uses Berlin time for timestamps and day boundaries.

```tsx
import { ChatContainer, MessageList } from '@reglyph/chats';

<ChatContainer locale="de-DE" timeZone="Europe/Berlin" height={420}>
  <MessageList messages={messages} dateSeparators="date" />
</ChatContainer>;
```

`locale` formats calendar dates. For the default relative headings, translate
**Today** and **Yesterday** with `labels={{ today: 'Heute', yesterday: 'Gestern' }}`.
Use `dateSeparators={false}` to hide automatic headings. Manual separators stay visible.

## Load older messages

Pass your application's state and handlers to the list. Keep the initial
load and the next page separate so a failed request for older messages
leaves the current page readable.

```tsx
<MessageList
  key={dialogId}
  aria-label="Conversation history"
  messages={messages}
  loading={loading}
  error={error}
  onRetryLoad={reload}
  hasOlder={hasOlder}
  loadingOlder={loadingOlder}
  olderError={olderError}
  onLoadOlder={loadOlder}
  onAtEndChange={setAtEnd}
/>
```

1. Set `hasOlder` when a previous page exists. Scrolling to the top or
   choosing **Load older messages** calls `onLoadOlder`.
2. Set `loadingOlder` while the request runs. Merge the returned records
   into a new array, deduplicate by ID and sort oldest first.
3. Clear `loadingOlder`. Set `hasOlder` to `false` when you run out of
   pages. If the request fails, set `olderError` to pause automatic loading.
   Leave `onLoadOlder` in place for manual retries.

When scrolling triggers a load, the first visible row and its offset
preserve the reading position. Choosing **Load older messages** moves
focus into the log and shows the start of the new page. Moving focus
elsewhere or scrolling while the request runs cancels that jump.

For custom image renderers, reserve space with `width` and `height` so
images loading above the viewport cause fewer layout changes.

## Keep polling independent

The [widget HTTP API](/html-widget/http-api/#load-and-update-history)
returns two cursors.
Use `before` to fetch older pages. Start polling from the **first** page's
`after` value, then advance it only after processing all events in a batch.
Taking `after` from an older-page response could skip an incoming message.

## Track read position

The list follows new arrivals within 48 CSS pixels of the bottom. Farther
up, readers see **New messages** and can jump to the latest row. Sending
a message also returns them to the bottom.

Use `onAtEndChange` to track whether the scroll position is within 1 CSS
pixel of the bottom. The last row may be visible before that point.
Also check the active conversation, tab visibility and panel visibility
before sending a read receipt. Repeat the check when the tab becomes
visible again, even if the scroll position stayed the same.

If you queue a receipt behind a pending request, check that the target
message is still available before sending it. Keep failures tied to the
message ID. Clear the error and retry action when a newer revision marks
that message as `seen`. If the failed request finishes after the update,
keep the confirmed status. A later visible message can advance the marker
even if the previous receipt failed. The
[standalone widget](/html-widget/http-api/#load-and-update-history) handles
this automatically.

## Check the behavior

1. In the [MessageList example](/components/message-list/), choose
   **history**, then **Load older messages**. The first page gains a
   **Welcome back!** row. The history keeps keyboard focus.
2. In [Performance](/demos/playground/?view=performance), scroll into
   the middle of the history and switch virtualization on and off.
   Check that the same part of the conversation stays visible.
3. In the [two-way demo](/guides/connecting-your-api/#run-the-local-demo),
   send enough messages to fill the panel. Scroll up in the customer
   view, then send a message from the agent. The customer should see
   **New messages** without losing their place. This demo keeps a single
   window of the last 200 messages in memory.
