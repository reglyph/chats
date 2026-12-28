---
title: Connecting your API
description: Map server messages to React rows, handle acknowledgments and test a conversation locally.
---

The React components render data and call your handlers. Use your existing
HTTP client or real-time connection for delivery. The standalone
[HTML widget](/html-widget/installation/) accepts a
[standard HTTP API](/html-widget/http-api/) or a
[custom adapter](/html-widget/javascript-api/#connect-a-custom-api).

## Send a message over HTTP

This JSON endpoint accepts text and an optional `replyToId`. For local files,
use [multipart uploads](/guides/attachments/) or upload first and send the IDs.

Keep the request in a function that returns the [saved message](#saved-messages).
The [React quick start](/getting-started/react-quick-start/#connect-your-backend)
calls `saveMessage` from a hook and appends the result to the history.
Returning the saved message from `onSend` alone clears the draft but
does not insert a row in `MessageList`.

```ts title="saveMessage.ts"
import type { ChatMessage, SendPayload } from '@reglyph/chats';

export async function saveMessage(draft: SendPayload): Promise<ChatMessage> {
  const response = await fetch('/api/messages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(draft),
  });

  if (!response.ok) throw new Error('Could not send message');
  return response.json();
}
```

With TanStack Query, use `saveMessage` as `mutationFn` and pass
`mutation.mutateAsync` to ChatInput. Insert the confirmed row in
`onSuccess`, or let your subscription update the cache. Use one stable ID
to merge the two paths. A callback that calls `mutate` and returns nothing
acknowledges the draft before the request completes.

`fetch` resolves even on HTTP 409 or 500. Check `response.ok` before parsing
the body. Throw to keep the draft, files and quote and show a built-in error.
Return `false` to keep them while rendering your own error. Returning a raw
unsuccessful fetch `Response` also triggers the built-in error. An ordinary
application object with an `ok` field has no special meaning.

## Saved messages

The React quick start expects one saved `ChatMessage` in the response
body. Here's a reply as it appears to the sender.

```ts title="saved.ts"
import type { ChatMessage } from '@reglyph/chats';

export const saved = {
  id: 'm8',
  type: 'outgoing',
  createdAt: '2026-03-04T20:31:00Z',
  text: 'Yes, that works.',
  delivery: 'sent',
  replyTo: { id: 'm7', state: 'available', author: 'Ari', excerpt: 'At noon?' },
} satisfies ChatMessage;
```

| Field                       | What the UI needs                                                                                                                                    |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`, `createdAt`, `text`   | A stable string ID unique to the conversation, an ISO timestamp with an offset or Z, and a string. Use an empty string for a file without a caption. |
| `type`                      | `incoming`, `outgoing` or `system`, relative to the viewer.                                                                                          |
| `delivery`, `retryable`     | Optional on outgoing rows only. Delivery can be `sending`, `sent`, `delivered`, `seen`, `failed` or `unknown`.                                       |
| `author`                    | Optional object with `id`, `name` and optional `avatarUrl`.                                                                                          |
| `attachment`, `attachments` | One [file](/guides/attachments/#attachment) or an ordered array. The array takes precedence.                                                         |
| `replyTo`                   | A saved `Quote` as above or `{ id, state: 'unavailable' }` when access to the original is gone. `replyToId` belongs to the outgoing draft.           |
| `unavailable`               | Set to `true` to hide the original content of this row.                                                                                              |

`separatorBefore` is a React node that your UI can add to start a new
group. Keep it out of JSON. A TypeScript annotation on `response.json()`
does not validate the response. In production, validate the wire data
before adding it to the conversation.

## Map your service to the UI

Pass [MessageList](/components/message-list/) a new array ordered oldest
first. Compare the sender with the current viewer to choose `incoming`
or `outgoing`. Only outgoing rows accept `delivery`.

This text-only mapper uses the package's [RemoteMessage](/html-widget/javascript-api/#connect-a-custom-api)
type. Adapt the input to your service's response.

```ts title="toRow.ts"
import type { ChatMessage, RemoteMessage } from '@reglyph/chats';

export function toRow(
  record: RemoteMessage,
  viewerId: string,
  rowId = record.id,
): ChatMessage {
  const row = {
    id: rowId,
    text: record.unavailable ? '' : record.body,
    createdAt: record.createdAt,
    unavailable: record.unavailable ?? false,
    ...(!record.unavailable && record.replyTo
      ? { replyTo: record.replyTo }
      : {}),
  };
  if (record.kind === 'system') return { ...row, type: 'system' };
  if (record.senderId !== viewerId) return { ...row, type: 'incoming' };
  return { ...row, type: 'outgoing', delivery: record.delivery ?? 'sent' };
}
```

## Send and confirm

For a server-confirmed chat, pass your async function to `<ChatInput onSend={sendMessage} />`.
It receives the text and optional `replyToId`. The server assigns the message ID
and timestamp. Apply the saved row and its quote to your query cache or refetch
the history. The local draft clears when the request succeeds.

If you show optimistic rows, keep their local keys stable. When the original key
differs from the server ID, use `onReply(id)` to select the server quote and pass
it as `replyTo` on ChatInput. To observe built-in selection without replacing it,
use `onBeforeReply`. The [reply guide](/components/message-list/#replies-and-attachments)
explains how to cancel an individual selection.

1. In [ChatInput](/components/chat-input/), enqueue the draft in `onSend`.
   Return `false` on rejection. On acceptance, clear any controlled text and append
   an outgoing row with a unique `id` and `delivery: 'sending'`.
2. Include a stable `clientId` in the request. When a response or change
   event arrives, match that key and pass the pending row's ID to `toRow`
   as `rowId`. Replace the row in a new array and keep the server ID for
   replies and read receipts.
3. Handle events and responses through the same update path. If confirmation
   is lost, [check history or retry safely](/guides/error-handling/).

Scope drafts, history and pending requests to the signed-in user and
conversation. Cancel obsolete requests when the user signs out.

## Run the local demo

The [demo](https://github.com/reglyph/chats/tree/master/examples/tanstack-ws)
runs the HTTP and WebSocket examples on one local server. Use the Node.js
version in `.nvmrc`. If you already have the repository, start at `npm ci`
in the project root.

```sh
git clone https://github.com/reglyph/chats.git
cd chats
npm ci
npm run demo
```

1. Open the [HTTP quick start](http://127.0.0.1:4192/quick) and
   [agent view](http://127.0.0.1:4192/?as=agent). Send **Hello!** in the
   first tab. The saved row appears in both tabs. The HTTP view only shows
   messages sent from that tab. Choose **Reply** and inspect the second
   request for `replyToId`.
2. Open [both live views](http://127.0.0.1:4192/) to exchange replies in
   both directions. Compare the draft and receipt below the panels.
3. Send more than 2,000 characters in the HTTP view to see a rejected
   request preserve the text. Shorten it and retry. To exercise a lost
   receipt, run the [recovery test](/guides/error-handling/#simulate-a-lost-confirmation).

[Chat.tsx](https://github.com/reglyph/chats/blob/master/examples/tanstack-ws/Chat.tsx)
uses TanStack Query. [room.ts](https://github.com/reglyph/chats/blob/master/examples/tanstack-ws/room.ts)
applies WebSocket events and reuses an operation key across an uncertain
retry. The [server](https://github.com/reglyph/chats/blob/master/examples/tanstack-ws/server.mjs)
stores 200 text messages in memory and has two fixed roles. Use sample data
only. Restarting clears the room. For file uploads and the standalone widget,
see the separate [widget HTTP contract](/html-widget/http-api/).

### What the WebSocket confirms

- **History**. A connected socket can still fail to load history. The
  query retries three times. Choose **Retry** after the service recovers
  to reload history and enable the composer.
- **New messages**. The server broadcasts the full row to each subscribed
  viewer, including the sender, before returning a separate receipt with
  `id` and `createdAt`. Only the broadcast appends a row. If your server
  omits the sender's event, return the whole record and merge it by ID
  in `onSuccess`, or refetch history.
- **Lost confirmation**. The send mutation has automatic retries disabled.
  A matching broadcast can confirm the write. If both frames are lost,
  reconnect and retry the unchanged draft in the same tab. This reuses
  `operationId` while the original is in the demo's 200-row history.
  Reloading the tab loses the key. An intentional send after confirmation
  gets a new one.
