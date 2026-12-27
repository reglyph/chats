---
title: JavaScript API
description: Mount support with a custom adapter and manage the session throughout a page or SPA route.
---

The classic script registers `window.ReglyphChats`. Use `version` to identify
the build and `get(widgetId)` to find the handle for a tag or manual mount.
An unknown or destroyed ID returns `undefined`. Both built-in and custom
adapters require a [secure host page](/html-widget/installation/#verify-the-result)
with `crypto.randomUUID()` for sending.

## Manual mounting

Load the widget first. With `defer`, the browser runs these two classic scripts
in document order after parsing the page.

```html
<script defer src="/widget.js" data-auto="false"></script>
<script defer src="/support.js"></script>
```

```js title="support.js"
const support = window.ReglyphChats.mount({
  widgetId: 'store',
  api: '/api/support',
  labels: { open: 'Contact us' },
});

document.querySelector('#help')?.addEventListener('click', () => {
  support.open();
});
```

Supply exactly one of `api` or `adapter`. Passing the same ID and initial
settings again returns the original handle. Use the same adapter object
for repeated calls. Invalid options throw a short configuration error.

| Method                              | Effect                                                                                                                                                       |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `open()`                            | Focus the panel. Reopening preserves focus inside it. Only the first open starts the session and requests history.                                           |
| `close()`                           | Minimize and keep the draft. The launcher shows unread messages from the loaded conversation. Polling pauses in hidden tabs and resumes at the saved cursor. |
| `update({ theme, locale, labels })` | Merge appearance settings and individual labels while preserving conversation state.                                                                         |
| `destroy()`                         | Cancel pending work, dispose the adapter, release temporary URLs and remove the instance. Calling it again is safe.                                          |

```js
const panel = window.ReglyphChats.get('store');
panel?.update({ theme: 'dark', labels: { send: 'Submit' } });
```

On sign-out or route teardown, call `panel?.destroy()` immediately, including
in a hidden tab. Create a fresh instance when the next user signs in. Closing
alone preserves the previous user's data.

## Reconnecting after expiry

A session error removes the conversation from view. The instance holds
only the unsent text and selected reply ID in memory, even if you chose a
reply before typing. **Reconnect** restores them after the server returns
the same `viewerId` and `dialogId` and a successful history response. Use stable IDs unique to that account
and conversation. An original missing from the first page can become
available when older messages load. Until then, cancel the unavailable quote
or select a new one before sending.

Reserve `state: 'unavailable'` on a quote for a loss of access. Even one
such quote hides the original and its other quotes in the active conversation.
Keep a valid excerpt when the original is simply on another page.

Changing accounts or conversations, losing access, calling `destroy()` or
reloading the page discards this recovery data. Reattach files manually.
Failed and unconfirmed sends are separate from the draft. The widget
does not replay those requests on reconnection. Check server history
before resending a message whose outcome was unknown.

## Connect a custom API

Implement `SupportAdapter` to use your own endpoints and authentication.
Load `widget.js` with `data-auto="false"` before calling `startSupport`.
The [in-memory adapter](https://github.com/reglyph/chats/blob/master/website/public/widget-demo.js)
powers the [interactive HTML example](/getting-started/html-quick-start/#try-the-panel).

```ts title="startSupport.ts"
import type { SupportAdapter, WidgetHandle } from '@reglyph/chats';

export function startSupport(adapter: SupportAdapter): WidgetHandle {
  if (!window.ReglyphChats) throw new Error('Load widget.js first');
  return window.ReglyphChats.mount({ widgetId: 'store', adapter });
}
```

| Adapter member          | Contract                                                                                                                                                                     |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `openSession`           | Return `viewerId`, `dialogId` and optional `filePolicy` with accepted MIME types, `maxBytes` and optional `maxFiles`.                                                        |
| `history`               | Return `items`, `before` (or `null`) and `after`. Use `before` to load older pages.                                                                                          |
| `changes`               | Fetch changes from `after`. Return `items` and the next `after`.                                                                                                             |
| `send`                  | Return the saved `RemoteMessage`. Keep the request's `clientId` on the response and corresponding events.                                                                    |
| `idempotentSend`        | Set to `true` only if retrying the same key cannot create a duplicate.                                                                                                       |
| `upload` and `download` | Optional. Return an `Attachment` from `upload(file, context)` and a `Blob` from `download` for protected files. The picker requires both an upload method and a file policy. |
| `read` and `dispose`    | Optional. Advance the server read marker and release resources on teardown.                                                                                                  |

The optional `deleteMessage` member is reserved. The widget does not
call it or expose a deletion action. `ChatClient` and `Inbox` are
internal implementation details. Use `WidgetHandle` for the instance.

Return stable IDs, positive `seq` and `version` values, ISO timestamps and
plain text. A single-file policy uses `attachmentId`. A policy allowing
multiple files uses ordered `attachmentIds`. Use the same
[file policy](/html-widget/http-api/#enable-attachments) and
[message fields](/html-widget/http-api/#message-fields) as the HTTP adapter,
with two exceptions. Custom adapters may omit `delivery` and can return
system rows with `kind: 'system'`, `id`, `seq`, `version`, `body` and `createdAt`.

Honor each request's `signal`.
Reject with an object matching `AdapterError` to distinguish session expiry,
conversation or resource denial and operation errors. Set `rejected: true`
only when the service confirms that it did not save the message. For an
uncertain send, the widget can check history or retry an idempotent write.

For directly accessible files, supply a relative URL or a blob URL.
The standalone widget has no trusted-origin list for absolute HTTPS URLs,
even for the host's origin. A blocked `url` can prevent the download
fallback. For protected files, omit `url` entirely and implement `download`.

For protected files without a URL, the widget calls `download` when the
visitor selects **Load file** or an image preview becomes visible. Pass
the `signal` from each `download` call to your file request. The widget can
abort an individual transfer when its last message is withdrawn. It ignores
late responses from cancelled transfers. See
[when files load](/html-widget/http-api/#when-files-load) for queue and
cache limits. The host remains responsible for releasing any blob URLs it
supplies directly.

Use the [resource error codes](/html-widget/http-api/#rejected-replies-and-files)
when rejecting a send. For example, `QUOTE_UNAVAILABLE` lets the visitor edit
a reply without the quote and keep the uploaded files. You can translate
the new actions with `labels.loadFile` and `labels.editMessage`.

See the [adapter types](https://github.com/reglyph/chats/blob/master/src/types/transport.ts),
[widget options and handles](https://github.com/reglyph/chats/blob/master/src/widget/types/common.ts)
and [error handling guide](/guides/error-handling/).
