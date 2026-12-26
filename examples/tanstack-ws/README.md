# TanStack Query, WebSocket and HTTP

Try two views of order #4821. Start in the repository root with Node.js
from `.nvmrc` and npm.

```sh
npm ci
npm run demo
```

Open [both views](http://127.0.0.1:4192/) or separate tabs for the
[customer](http://127.0.0.1:4192/?as=customer) and
[agent](http://127.0.0.1:4192/?as=agent). Choose **Reply**, type a message
and press **Enter**. Below the chat you can compare the original
`onSend` payload with the receipt from the server. To select a different
port, run `npm run demo -- 4193` at the repository root.

The [HTTP quick start](http://127.0.0.1:4192/quick) runs the [README component](./QuickChat.tsx).
It displays only this tab’s sends. The server returns a complete `ChatMessage`
for each `POST /api/messages`, including quoted text when a reply is selected.
Watch the [agent](http://127.0.0.1:4192/?as=agent) receive these messages live.
Try sending more than 2,000 characters to see a rejected request keep its draft.
The HTTP example has no automatic retry or operation key. Use the WebSocket
example below to try recovery from a lost receipt.

- [Chat.tsx](./Chat.tsx) passes `useMutation`'s `mutateAsync` to ChatInput.
  TanStack Query reads history and caches the rows for each viewer.
- [room.ts](./room.ts) sends requests and applies WebSocket events to the
  query cache. A sender's own broadcast can confirm a write even when the
  separate receipt is lost. If both frames are lost, retry the unchanged
  draft to reuse the operation key. After confirmation a new send gets
  a fresh key, even when the text matches.
- [server.mjs](./server.mjs) assigns message IDs, timestamps and quoted
  text. It replays the original receipt for a matching operation while the
  message remains in its 200-row in-memory history.

Use synthetic data only. This loopback demo has two fixed roles and no
authentication. Restarting clears the history. In production, persist
operation keys with writes and scope them to the authenticated sender
and conversation.

From `examples/tanstack-ws`, run `npm run check` to check the client. With the repository's Playwright
Chromium installed, run `npm test` in this directory to test lost receipts,
reconnection, replies and intentional repeated sends on an ephemeral port.
