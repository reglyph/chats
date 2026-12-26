---
title: Connecting your API
description: Map server messages to React rows, handle acknowledgments and test a conversation locally.
---

The React components render data and call your handlers. Use your existing
HTTP client or real-time connection for delivery. The standalone
[HTML widget](/html-widget/installation/) accepts a
[standard HTTP API](/html-widget/http-api/) or a
[custom adapter](/html-widget/javascript-api/#connect-a-custom-api).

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

Try the [WebSocket example with TanStack Query](https://github.com/reglyph/chats/tree/master/examples/tanstack-ws)
for a customer and agent signed into the same sample conversation.

The [standalone playground](https://github.com/reglyph/landing/tree/develop/playground)
includes a sample client and an in-memory server. To try the visitor and
agent views, clone the example and start both services.

```sh
git clone --branch develop --single-branch https://github.com/reglyph/landing.git
cd landing/playground
npm ci
npm install --no-save @reglyph/chats@0.20
npm run demo
```

Open the [visitor window](http://127.0.0.1:5189/?view=http&identity=visitor)
and select **Open as agent**. Send a question, reply from the agent and
try [pagination](/guides/message-history/) or a
[lost confirmation](/guides/error-handling/#simulate-a-lost-confirmation).
Use sample data only. Restarting the server clears messages and files.

The [sample server](https://github.com/reglyph/landing/blob/develop/playground/demo/api/README.md#wire-contract)
and [reference client](https://github.com/reglyph/landing/blob/develop/playground/demo/client/client.ts)
support two response formats. Both examples live outside the npm package.
