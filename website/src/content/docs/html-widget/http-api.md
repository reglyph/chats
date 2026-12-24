---
title: HTTP API
description: Implement session creation, history, polling, message delivery and uploads for the standalone support widget.
---

The [script tag](/getting-started/html-quick-start/) uses the routes below.
With `data-api="/api/support"`, the first request goes to
`POST /api/support/session`. All successful responses must be JSON objects
except file downloads. The widget rejects redirects.

The built-in adapter retries sends with the original `clientId`. If your
service cannot deduplicate writes or uses a different response format, use a
[custom adapter](/html-widget/javascript-api/#connect-a-custom-api).

## Open a session

On first open, the widget posts `{ "widgetId": "store" }` to `/session`.
Authenticate the visitor on your server and choose the conversation they
can access. The public widget ID identifies the integration. A successful
response looks like this.

```json
{
  "viewerId": "visitor-8",
  "dialogId": "order-42",
  "token": "example-session-token"
}
```

Only the initial request can include same-origin cookies. Subsequent requests
send `Authorization: Bearer <token>` and omit cookies. See
[site and API policies](/html-widget/configuration/#site-and-api-policies)
for cross-origin requests.

## Load and update history

Use the returned `dialogId` for `:id`. IDs and cursors are nonempty strings.

| Request                                       | Response                                                                                                    |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `GET /dialogs/:id/messages?limit=30`          | Latest page of messages, an older-page cursor and a change cursor.                                          |
| `GET /dialogs/:id/messages?limit=30&before=…` | Earlier page in the same format. Use `before: null` for the oldest page.                                    |
| `GET /dialogs/:id/events?after=…`             | `{ items, after }` with new and revised messages since that cursor.                                         |
| `POST /dialogs/:id/read`                      | Accept `{ messageId }` and advance the read marker through that message. Return a JSON object such as `{}`. |

For an empty conversation, return a valid starting cursor.

```json
{ "items": [], "before": null, "after": "0" }
```

Polling starts at the first page's `after`. The widget keeps polling while
minimized and pauses when the tab is hidden. Each event response must include
the cursor for the last change it covers, even when `items` is empty.

The widget queues the latest visible read target while a previous receipt
is pending. It skips a queued message if an event withdraws it. A failure
on `/read` applies to that message only. If a later revision of the same
message has `delivery: 'seen'`, the widget clears the error and **Retry**,
even if the failed response arrives after the revision. A newer visible
message can advance the marker after a permanent failure. Keep the server
marker monotonic.

## Send a message

`POST /dialogs/:id/messages` accepts `{ clientId, text }` with optional
`replyToId` and file IDs. Return the saved message directly. Use the same
record format in history and events.

```json
{
  "id": "message-7",
  "clientId": "89c84909-719d-4fed-9a9f-d5afe5539030",
  "senderId": "visitor-8",
  "seq": 7,
  "version": 1,
  "body": "When can I collect my order?",
  "createdAt": "2026-03-04T20:30:00Z",
  "delivery": "sent"
}
```

- Match a send to the authenticated `senderId`, conversation and `clientId`.
  Return the existing record for a repeat of the same request. Reject a
  different payload with the same key. Echo `clientId` on confirmations and
  subsequent updates so a polling response can confirm a pending send.
- Assign each message a stable `id` and a positive integer `seq` for its
  position. Increment the positive integer `version` on each revision,
  including delivery changes. Every record needs `delivery` set to `sent`,
  `delivered` or `seen`.
- For a reply, resolve `replyToId` within the conversation. Include
  `replyTo: { id, state: 'available', author, excerpt }` with the original
  sender ID as `author`. If the original is removed, return
  `{ id, state: 'unavailable' }` for the quote and `unavailable: true` on
  the original. Remove inaccessible text and files from both responses.

## Enable attachments

To show the picker, add `filePolicy` to the session response.

```json
{
  "filePolicy": {
    "accept": ["image/png", "application/pdf"],
    "maxBytes": 10485760,
    "maxFiles": 3
  }
}
```

1. Accept one multipart field named `file` per
   `POST /dialogs/:id/attachments`. Validate the file and return
   `{ id, kind, name, size }` with `kind` set to `image` or `file` and
   `size` in bytes.
2. With `maxFiles` above one, a send includes ordered `attachmentIds`.
   Return matching descriptors in `attachments`, in the same order. For
   `maxFiles: 1` or an omitted count, use `attachmentId` and `attachment`.
   Allow an empty caption for file messages.
3. Serve file bytes at `GET /dialogs/:id/attachments/:fileId` with the
   [matching content type](https://github.com/reglyph/chats/blob/master/src/adapters/http/constants/downloadTypes.ts).
   Parameters such as `charset=utf-8` are accepted on supported types.
   The widget ignores URLs in HTTP file descriptors.

### When files load

For `kind: 'file'`, the widget shows the name and size. Select **Load file**
to fetch the bytes, then open or download the file. Opening a conversation
or receiving a document while minimized does not fetch document bytes.

When you activate **Load file** with the keyboard, focus stays in the chat
while the file loads. It moves to **Open** on success or **Retry download**
after a temporary failure. If you move to the message field or another
control, focus stays there. **Escape** still minimizes the chat.

For `kind: 'image'`, previews load when visible. Images larger than 32 MiB
require a click. Each conversation runs up to three downloads at once.
When a slot opens, selected files take priority over queued previews.
Scrolling a preview out of view, minimizing the chat or hiding the tab
pauses that queued preview until it becomes visible again. Downloads
already in progress can finish.

When an event withdraws the last message referencing a file, the widget
cancels its download and releases its cached URL. A file shared by other
available messages remains usable.

The widget caches up to 32 files or 32 MiB, whichever limit comes first.
A larger file stays available on its own until the next download. Use
**Load file** to fetch an evicted item again.

## Report a failure

Use a non-success status and a JSON object. Set `rejected: true` only if
the server can confirm that no write occurred.

```json
{
  "scope": "operation",
  "code": "RATE_LIMITED",
  "retryable": true,
  "rejected": true
}
```

Use `session` for expired credentials, `dialog` for lost conversation access,
`resource` for an unavailable file or quote and `operation` for other
failures. Codes contain 1–48 uppercase ASCII letters or underscores.

### Rejected replies and files

For a confirmed rejection of a send, use `scope: "resource"`,
`rejected: true`, `retryable: false` and the code for the affected part.

| Code                     | Recovery                                                                                                                      |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| `QUOTE_UNAVAILABLE`      | **Edit without quote** restores the text and all attachments. The widget also recognizes `QUOTE_DELETED` and `QUOTE_REMOVED`. |
| `ATTACHMENT_UNAVAILABLE` | **Edit without attachments** restores the text and quote.                                                                     |

When a reply contains both a quote and files, an unknown resource code
offers **Edit message**. This restores both parts for manual editing.
With files alone a resource rejection offers **Edit without attachments**.
The widget waits for an empty composer before restoring a rejected message.

If the write outcome is uncertain, omit `rejected`. The widget keeps the
original request for confirmation. See [error handling](/guides/error-handling/)
to test a lost confirmation.
