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

If your endpoint already returns a [ChatMessage](/components/message-list/),
pass a function like this to `<ChatInput onSend={sendMessage} />` and update
your history from the receipt. The [React quick start](/getting-started/react-quick-start/)
shows how to append the saved row. Returning it from `onSend` alone clears
the local draft but does not insert a row in `MessageList`.

```ts title="sendMessage.ts"
import type { ChatMessage, SendPayload } from '@reglyph/chats';

export async function sendMessage(draft: SendPayload): Promise<ChatMessage> {
  const response = await fetch('/api/messages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(draft),
  });
  if (!response.ok) throw new Error('Could not send message');
  return response.json();
}
```

With TanStack Query, use the function as `mutationFn` and pass
`mutation.mutateAsync` to ChatInput. Insert the confirmed row in
`onSuccess`, or let your subscription update the cache. Use one stable ID
to merge the two paths. A callback that calls `mutate` and returns nothing
acknowledges the draft before the request completes.

`fetch` resolves even on HTTP 409 or 500. Check `response.ok` before parsing
the body. Throw to keep the draft, files and quote and show a built-in error.
Return `false` to keep them while rendering your own error. Returning a raw
unsuccessful fetch `Response` also triggers the built-in error. An ordinary
application object with an `ok` field has no special meaning.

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
    replyTo: record.unavailable ? undefined : record.replyTo,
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

Use Node.js from `.nvmrc` and npm. The [example](https://github.com/reglyph/chats/tree/master/examples/tanstack-ws)
builds the library from this checkout and starts one loopback server.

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
