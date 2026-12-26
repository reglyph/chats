---
title: Installation
description: Copy the standalone widget from the npm package and load it with a classic script tag.
---

Install the package in the project that builds your site.

```sh
npm install @reglyph/chats
```

## Copy the widget

If your site serves `public/` at the root, save the following as
`copy-widget.mjs` and run `node copy-widget.mjs` during your build.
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

Use a classic script so the widget can read its settings from `document.currentScript`.
React, styles and icons are bundled.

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

Check `window.ReglyphChats.version` after the script loads. Open the launcher
and look for a session request followed by a history request. If the launcher
is missing, check the script URL and [configuration errors](/html-widget/configuration/#troubleshooting).

For versioned assets, serve both files under the same directory, such as
`/chats/0.20.0/`, and update the script URL on each release.
