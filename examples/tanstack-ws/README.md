# TanStack Query and WebSocket

Try two views of order #4821. Start in the repository root with Node.js
from `.nvmrc` and npm.

```sh
npm ci
npm run build
cd examples/tanstack-ws
npm ci
npm start
```

Open [both views](http://127.0.0.1:4192/) or separate tabs for the
[customer](http://127.0.0.1:4192/?as=customer) and
[agent](http://127.0.0.1:4192/?as=agent). Choose **Reply**, type a message
and press **Enter**. Below the chat you can compare the original
`onSend` payload with the receipt from the server. To select a different
port, run `npm start -- 4193`.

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

Run `npm run check` to check the client. With the repository's Playwright
Chromium installed, run `npm test` in this directory to test lost receipts,
reconnection, replies and intentional repeated sends on an ephemeral port.
