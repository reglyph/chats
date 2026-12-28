---
title: Installation
description: Copy the standalone widget from the npm package and load it with a classic script tag.
---

Install the package in the project that builds your site. The widget
bundles React and its styles, so it works on plain HTML pages.

```sh
npm install @reglyph/chats
```

## Copy the widget

If your site serves `public/` at the root, save the following as
`copy-widget.mjs` and run `node copy-widget.mjs` during your build
with a [supported Node.js version](/getting-started/installation/#requirements).
Ship the third-party notices alongside the script.

```js title="copy-widget.mjs"
import { copyFile, mkdir } from 'node:fs/promises';

const source = new URL(import.meta.resolve('@reglyph/chats/widget.js'));
await mkdir('public', { recursive: true });
await copyFile(source, 'public/widget.js');
await copyFile(
  new URL('THIRD_PARTY_NOTICES.txt', source),
  'public/THIRD_PARTY_NOTICES.txt',
);
```

## Add it to your page

Serve the **host page** over HTTPS. For local development use localhost.
The widget calls `crypto.randomUUID()` to create a message ID before invoking
either adapter. An insecure page can load history and still fail to send.

Use a classic script so the widget can read its settings from `document.currentScript`.

```html
<script
  defer
  src="/widget.js"
  data-widget-id="store"
  data-api="/api/support"
></script>
```

Point `data-api` at a [compatible API](/html-widget/http-api/)
or [mount with your own adapter](/html-widget/javascript-api/#connect-a-custom-api).
On sign-out, [destroy the instance](/html-widget/javascript-api/#manual-mounting)
to clear the previous user's draft and history.

If your site provides the launcher, [load the script on the first click](/html-widget/events/#detect-script-loading)
to keep the initial download off the page's critical path.

## Verify the result

1. In the console, check `window.ReglyphChats.version`, `window.isSecureContext === true`
   and `typeof globalThis.crypto?.randomUUID === 'function'`.
2. Open the launcher. In the Network panel, look for a session request
   followed by a history request.
3. Send a test message. Verify `POST /api/support/dialogs/:id/messages`
   and the saved record, or check that your custom adapter's `send` ran.
   Reload and confirm the message appears only once.

If the launcher is missing or there is no POST, check the
[troubleshooting table](/html-widget/configuration/#troubleshooting).

For versioned assets, serve both files under the same directory, such as
`/chats/0.20.0/`, and update the script URL on each release.
