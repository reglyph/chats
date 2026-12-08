# Local conversation API

Run `npm run demo` from the repository root to start the playground on
port 5189 and its API on 4191.
For the API alone, use `node examples/api/server.mjs` and check
[its health endpoint](http://127.0.0.1:4192/health).

Use synthetic messages only. This loopback fixture lets anyone choose a demo
identity. Restarting it clears all data. Each room holds two conversations,
with a limit of 512 messages per conversation, 64 rooms and 256 active
sessions. Opening another session at capacity expires the oldest token.
Requests accept up to 32 KiB of JSON and 4,096 UTF-16 code units per message.

## Try both formats

From a TypeScript module in `examples/playground`, create a fresh adapter for
each viewer. Run the example again with `format: 'alternate'` to read the
same records through the second protocol.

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

Both clients use the same `widgetId` to join a room. Choose 1–64 ASCII
letters, digits, underscores or hyphens. The visitor sees conversation
`a` with 90 messages over five days. The guest sees `b`, initially empty.
The agent can access both and starts in `a`.

The [HTTP adapter](../../integration/reference/http/index.ts) opens a session
with `Authorization: Bearer demo-visitor`, `Bearer demo-guest` or
`Bearer demo-agent`. A host can supply the initial `authorization` header.
Subsequent requests carry the returned bearer token in memory. The adapter
omits cookies and refuses redirects. The fixture accepts browser requests
from `http://127.0.0.1` on ports 5189 and 5173 and `http://localhost:4189`. A real deployment
needs its own authentication, access checks and storage.

## Wire contract

Prefix the same routes with `/alt` for the alternative format. Both formats
share the [store](store.mjs). The [decoder](../../integration/reference/http/decode.ts)
validates records before returning the same chronological history to React.

| Route                                | Standard                                                     | Alternate                                              |
| ------------------------------------ | ------------------------------------------------------------ | ------------------------------------------------------ |
| `POST /session`                      | Send `{ widgetId }`, receive `{ viewerId, dialogId, token }` | Send `{ widgetId }`, receive `{ user, thread, token }` |
| `GET /dialogs/:id/messages?limit=30` | `{ items, before, after }`                                   | `{ rows, previous, watermark }` with newest first      |
| `GET /dialogs/:id/events?after=…`    | `{ items, after }`                                           | `{ updates, next }`                                    |
| `POST /dialogs/:id/messages`         | Send `{ clientId, text }`, receive the saved record          | Send `{ request_id, content }`, receive `{ record }`   |
| `POST /dialogs/:id/read`             | Send `{ messageId }`                                         | Send `{ message_id }`                                  |

Standard records contain `id`, optional `clientId`, `seq`, `version`,
`senderId`, `body`, ISO `createdAt` and `delivery`. The alternative keys are
`message_id`, `request_id`, `position`, `revision`, `author`, `content`,
`timestamp` in epoch milliseconds and numeric `receipt`.

- Read older pages with `&before=…` until `before` is null. Limits range
  from 1 to 100. Start polling from the **first** snapshot's `after`.
  Advance it only after processing all revisions in an event response.
- A successful write means `sent` (1). When the service serves the other
  viewer that message it records `delivered` (2). A read request marks
  incoming messages through the supplied ID as `seen` (3). Each transition
  increments the version. Replaying a read cannot move a receipt backward.
- Keep the same request key and payload across retries. The service returns
  the current record for an existing key from that sender in that
  conversation. A changed payload returns HTTP 409.

## Fault injection

Set `X-Demo-Failure` on one request. Use `reject` to fail a send before
writing or `drop` to close the connection after writing. The adapter's
`nextFailure` callback can supply either value. Set `idempotentSend: false`
to send `X-Demo-Idempotent: false` and simulate a backend that accepts
duplicate keys. If confirmation is lost in that mode, check history or
wait for events. Reposting could duplicate the message.

Use `offline` for a temporary operation failure, `session` on a dialog
request to revoke its token or `dialog` to deny that request. Standard
errors carry `{ scope, code, retryable, rejected }`. The alternative API
returns `{ error: { target, reason, temporary, rejected } }`.
Only a confirmed failure before a write sets `rejected: true`.

Run `npm run test:unit -- integration/reference/__tests__/http.test.ts`
to exercise these [HTTP scenarios](../../integration/reference/__tests__/http.test.ts)
against a fresh instance on a random loopback port.
