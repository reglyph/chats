# Local conversation API

Run `npm run demo` from the repository root to start the playground on
port 5189 and its API on 4191. If another demo is running, use
`npm run demo -- --port 5190 --api-port 4194` and follow the printed URLs.
For the API alone, use `node examples/api/server.mjs` and check
[its health endpoint](http://127.0.0.1:4192/health).

Use synthetic messages and files only. This loopback fixture lets anyone choose a demo
identity. Restarting it clears all data. Each room holds two conversations,
with a limit of 512 messages per conversation, 64 rooms and 256 active
sessions. Opening another session at capacity expires the oldest token.
Requests accept up to 32 KiB of JSON and 4,096 UTF-16 code units per message.
The service holds at most 512 uploads and 128 MiB of file data across all rooms.
Unsent uploads count toward both limits until the service restarts.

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
const dialogs = await adapter.dialogs({ signal });
const first = await adapter.history({ dialogId, signal, limit: 30 });
const updates = await adapter.changes({ dialogId, signal, after: first.after });
```

Both clients use the same `widgetId` to join a room. Choose 1–64 ASCII
letters, digits, underscores or hyphens. The visitor sees conversation
`a` with 90 messages over five days. The guest sees `b`, initially empty.
The agent can access both and starts in `a`. Set `identity: 'agent'` to
inspect both summaries. The reference `InboxAdapter` adds `dialogs` to
the single-conversation contract. The React widget accepts an unread count
from its host. The playground uses `dialogs` even for a single visitor so
the badge can include messages beyond the loaded page.

The [HTTP adapter](../../integration/reference/http/index.ts) opens a session
with `Authorization: Bearer demo-visitor`, `Bearer demo-guest` or
`Bearer demo-agent`. A host can supply the initial `authorization` header.
Subsequent requests carry the returned bearer token in memory. The adapter
omits cookies and refuses redirects. The fixture accepts browser requests
from `http://127.0.0.1` on ports 5189, 5188 and 5173 and `http://localhost:4189`. A real deployment
needs its own authentication, access checks and storage.

## Standalone widget

Open the [plain page](http://127.0.0.1:5189/plain-html/) after starting
`npm run demo`. Its `data-api` points to `http://127.0.0.1:4191/support`.
The fixture maps `POST /support/session` to a synthetic visitor. All other
`/support` requests require the issued token and use the standard routes
below. The [manual example](../plain-html/adapter.js) uses the guest
identity and the alternate routes. Open the [agent inbox](http://127.0.0.1:5189/?view=http&identity=agent)
to reply in **Alex Morgan** or **Guest**.

On a real site, implement the standard routes under your API base.
Authenticate the initial `POST /session` from your site's session. The
single-tag client allows same-origin credentials only on that request.
It uses the returned token as `Authorization: Bearer <token>` in memory,
omits cookies on subsequent requests and refuses redirects. Treat
`widgetId` as public configuration. Validate access on the server and
enforce idempotency per sender, conversation and `clientId`. The widget
uses history, events, sends, read receipts and optional attachments. It
does not fetch the agent's dialog list.

Allow the page origin, `GET` and `POST`, and the `Authorization` and
`Content-Type` headers for a cross-origin API. Provide your own adapter
when authentication requires a custom handshake. Never ship the demo
identities or expose this local server in production.

## Wire contract

Prefix the same routes with `/alt` for the alternative format. Both formats
share the [store](store.mjs). The [decoder](../../integration/reference/http/decode.ts)
validates records before returning the same chronological history to React.

| Route                                     | Standard                                                                                       | Alternate                                                                                     |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `POST /session`                           | Send `{ widgetId }`, receive `{ viewerId, dialogId, token, filePolicy }`                       | Send `{ widgetId }`, receive `{ user, thread, token, limits }`                                |
| `GET /dialogs`                            | `{ items }`                                                                                    | `{ threads }`                                                                                 |
| `GET /dialogs/:id/messages?limit=30`      | `{ items, before, after }`                                                                     | `{ rows, previous, watermark }` with newest first                                             |
| `GET /dialogs/:id/events?after=…`         | `{ items, after }`                                                                             | `{ updates, next }`                                                                           |
| `POST /dialogs/:id/messages`              | Send `{ clientId, text, replyToId?, attachmentId?, attachmentIds? }`, receive the saved record | Send `{ request_id, content, reference_key?, asset_key?, asset_keys? }`, receive `{ record }` |
| `POST /dialogs/:id/read`                  | Send `{ messageId }`                                                                           | Send `{ message_id }`                                                                         |
| `POST /dialogs/:id/attachments`           | Send one multipart `file`, receive `{ id, kind, name, size }`                                  | Send one multipart `asset`, receive `{ asset: { key, category, label, bytes, href } }`        |
| `GET /dialogs/:id/attachments/:fileId`    | Receive file bytes with the validated MIME type                                                | Same                                                                                          |
| `DELETE /dialogs/:id/messages/:messageId` | Sender only, receive `{ ok: true }`                                                            | Same                                                                                          |

Conversation summaries use `id`, `title`, `status`, `unreadCount`, optional
`preview` and ISO `updatedAt`. The alternate fields are `thread`, `label`,
`presence`, `unread`, `snippet` and `timestamp` in epoch milliseconds.
The fixture uses synthetic contact names and presence. Empty conversations
omit both preview and time. A preview contains up to 140 Unicode code points
of text or a comma-separated list of filenames. Deleting the latest message
replaces its preview with “Message unavailable”.

Reading the list leaves delivery receipts and change cursors intact.
The unread count includes incoming messages that are still available and
have no read receipt. Each call returns a fresh snapshot scoped to the room
and viewer. Replace the previous count when refreshing the list.
The [reference inbox](../../integration/reference/inbox.ts) cancels obsolete
requests and filters revoked conversations from late responses. The example
refreshes visible summaries every 1.5 seconds and on thread updates, including
while support is minimized. A visible chat polls changes every 1.2 seconds.
The host pauses polling in a hidden tab. A read receipt requires a visible
last row and a change cursor covering the incoming messages.

Standard message records contain `id`, optional `clientId`, `seq`, `version`,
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
  conversation. Changing the text, original ID or ordered attachment IDs
  returns HTTP 409.

## Send an attachment and quote a message

Continue the TypeScript example above to send a text file in reply to the
last message on the page. A caption is optional. Reuse the same payload and
uploaded ID if the response gets lost.

```ts
const context = { dialogId, signal };
const note = new File(['Order #42'], 'order.txt', { type: 'text/plain' });
if (adapter.upload && adapter.download) {
  const file = await adapter.upload(note, context);
  const payload = {
    ...context,
    clientId: crypto.randomUUID(),
    text: '',
    attachmentId: file.id,
    replyToId: first.items.at(-1)?.id,
  };
  const saved = await adapter.send(payload);
  const bytes = await adapter.download({ ...context, attachmentId: file.id });
}
```

The session returns `filePolicy: { accept, maxBytes, maxFiles }` or `limits: { types, bytes, count }`.
The [upload handler](upload.mjs) accepts PNG, JPEG, GIF, WebP, PDF, plain text,
Markdown, CSV, Word, Excel, PowerPoint and ZIP files up to
10 MiB per file, with 8 KiB for multipart overhead. It checks the byte count,
filename, MIME type and format markers. Image decoding and malware scanning
are outside this local fixture.

Upload each file separately. Passing local `files` directly to `adapter.send`
returns `UPLOAD_REQUIRED` and leaves the message unsent.
Send up to ten IDs in `attachmentIds` or
`asset_keys` in the alternate format. The response includes `attachments` or
`assets` in the same order. Omit the single-file field when sending a list.
The server checks all IDs before publishing any file. Keep the same order on retry.

Only the uploading identity can read a pending file or attach it to a message.
The first successful send makes it available to participants in that conversation.
The adapter ignores wire links and fetches each file with the session token.
It returns a `Blob`. The host owns any object URL it creates for a preview.

The server resolves the original ID within the conversation. Replies include
`replyTo: { id, state: 'available', author, excerpt }` or
`reference: { key, hidden: false, label, snippet }`. The excerpt contains up to
140 characters from the text or filenames. Single-file messages use
`attachment` or `asset` and the same descriptor as the upload response.

Use `adapter.deleteMessage?.({ ...context, messageId })` as the original sender
to test revocation. Deletion frees all attached files, hides the original with
`unavailable: true` or `deleted: true` and increments each affected revision.
Replies retain only `{ id, state: 'unavailable' }` or `{ key, hidden: true }`.
Replaying the event log from an earlier cursor also hides the removed content.
An inaccessible file or quote returns HTTP 403 with scope `resource` and code
`ATTACHMENT_UNAVAILABLE` or `QUOTE_UNAVAILABLE`.

## Fault injection

Set `X-Demo-Failure` on one request. Use `reject` to fail a send before
writing or `drop` to close the connection after writing. The adapter's
`nextFailure` callback can supply either value. Set `idempotentSend: false`
to send `X-Demo-Idempotent: false` and simulate a backend that accepts
duplicate keys. If confirmation is lost in that mode, check history or
wait for events. Reposting could duplicate the message.

The client uses `unknown` for a lost acknowledgment in both modes.
With idempotency it offers a retry of the original request, including its
key, quote and ordered file IDs. A confirmed rejection before storage uses
`failed`. An operation error leaves the current draft intact. A session
error clears both the list and the conversation. A dialog error removes
only that conversation, and a resource denial removes access to that item.

Use `upload` to fail a multipart request before storage. The adapter sends
this header when `nextUploadFailure()` returns true. Set `resource` on a file
download to simulate a separate HTTP 403 while the conversation stays accessible.

Use `offline` for a temporary operation failure, `session` on a dialog
request to revoke its token or `dialog` to deny that request. Standard
errors carry `{ scope, code, retryable, rejected }`. The alternative API
returns `{ error: { target, reason, temporary, rejected } }`.
Only a confirmed failure before a write sets `rejected: true`.

Run `npm run test:unit -- integration/reference/__tests__/http.test.ts`
to exercise these [HTTP scenarios](../../integration/reference/__tests__/http.test.ts)
against a fresh instance on a random loopback port.
