---
title: Connecting your API
description: Run the visitor and agent demo, inspect its two HTTP formats, and map backend records to React messages.
---

The React components take messages and callbacks. The repository includes
a separate HTTP client and an in-memory server so you can test both sides
of a conversation. These examples live outside the npm package.

## Run the local demo

After [installing the repository dependencies](/getting-started/installation/),
start both processes at the repository root.

```sh
npm run demo
```

1. Open the [visitor window](http://127.0.0.1:5189/?view=http&identity=visitor)
   and select **Open as agent**. Keep the two windows side by side.
2. Send a question from the visitor. The agent sees it as an incoming
   message through a different API format.
3. Reply from the agent. Scroll up in the visitor window to load
   [older messages](/guides/message-history/) and test a
   [lost confirmation](/guides/error-handling/#simulate-a-lost-confirmation).

Use sample data only. The demo lets anyone on the local machine select an
identity. Restarting the process clears its history.

## Read the first page

Run this snippet in a TypeScript module inside `examples/playground/`
while `npm run demo` is running. The Vite app uses port 5189 and the API
uses port 4191. Both viewers need the same `widgetId` to join the same room.

```ts
import { createHttpAdapter } from '../../integration/reference/http/index.js';

const adapter = createHttpAdapter({
  baseUrl: 'http://127.0.0.1:4191',
  identity: 'visitor',
  format: 'standard',
});
const { signal } = new AbortController();
const { dialogId } = await adapter.openSession({ widgetId: 'store', signal });
const first = await adapter.history({ dialogId, signal, limit: 30 });
const updates = await adapter.changes({ dialogId, signal, after: first.after });
```

Try `format: 'alternate'`. Both formats read the same records. The adapter
converts alternate field names, timestamps and newest-first pages into the
same chronological data before React sees them.

## Map your service to the UI

Use the repository's `integration/reference/types.ts` as an example
contract. Your service can use different URLs and response shapes.

| Operation      | Local route                  | What the application keeps                        |
| -------------- | ---------------------------- | ------------------------------------------------- |
| Open a session | `POST /session`              | Viewer ID and active conversation ID              |
| Load history   | `GET /dialogs/:id/messages`  | Ordered records plus `before` and `after` cursors |
| Poll changes   | `GET /dialogs/:id/events`    | New revisions and the next `after` cursor         |
| Send           | `POST /dialogs/:id/messages` | Original `clientId` and text until confirmed      |
| Mark read      | `POST /dialogs/:id/read`     | Last incoming message ID the viewer reached       |

Convert each record into a `ChatMessage`. Compare the sender with the current
viewer to choose `incoming` or `outgoing`. Keep delivery state on outgoing
rows only. Pass a new array to [MessageList](/components/message-list/)
after applying updates.

## Follow one message through the code

- `examples/playground/HttpDemo.tsx` subscribes to the active chat and schedules polling.
- `integration/reference/client.ts` owns the queue, per-conversation drafts and retries.
- `integration/reference/messages.ts` matches the server response to the pending row by request ID.
- `examples/api/README.md` describes both wire formats and the available test failures.

For a real integration, supply your own authentication, access checks
and persistent storage. The demo's identity selector and temporary data
belong to the local example.
