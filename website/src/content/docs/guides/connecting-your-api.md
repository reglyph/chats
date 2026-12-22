---
title: Connecting your API
description: Map server messages to React rows, handle acknowledgments and test a conversation locally.
---

The React components render data and call your handlers. Use your existing
HTTP client or real-time connection for delivery. The standalone
[HTML widget](/html-widget/installation/) has its own API contract.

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
    unavailable: record.unavailable,
  };
  if (record.kind === 'system') return { ...row, type: 'system' };
  if (record.senderId !== viewerId) return { ...row, type: 'incoming' };
  return { ...row, type: 'outgoing', delivery: record.delivery };
}
```

## Send and confirm

1. In [ChatInput](/components/chat-input/), enqueue the draft in `onSend`.
   Return `false` on rejection. On acceptance, clear the draft and append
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

The [landing playground](https://github.com/reglyph/landing/tree/master/playground) includes a sample client and a temporary server. From its `playground/` directory, run the following commands.

```sh
npm ci
npm install --no-save @reglyph/chats
npm run demo
```

Open the [visitor window](http://127.0.0.1:5189/?view=http&identity=visitor)
and select **Open as agent**. Send a question, reply from the agent and
try [pagination](/guides/message-history/) or a
[lost confirmation](/guides/error-handling/#simulate-a-lost-confirmation).
Use sample data only. Restarting the server clears messages and files.

See the [HTTP routes and payloads](https://github.com/reglyph/landing/blob/master/playground/demo/api/README.md#wire-contract)
and the [reference client](https://github.com/reglyph/landing/blob/master/playground/demo/client/client.ts).
Both are repository examples, separate from the npm package.
