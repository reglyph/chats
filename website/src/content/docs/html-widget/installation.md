---
title: Installation
description: Load the standalone support panel on a plain HTML page and verify the build.
---

The classic script includes React, React DOM, styles and icons. Serve it
on your site and connect your own [support API](/html-widget/configuration/).
For an existing backend, use the [custom adapter](/html-widget/javascript-api/).

## Choose a source

### From the repository

Install the dependencies and build only the widget at the repository root.

```sh
npm ci
npm run build:widget
```

The output is `dist/widget.js`. The full `npm run build` command also creates this file. Run `npm run demo` to serve both HTML examples and the local HTTP API.

### From the installed package

If you already [installed the archive](/getting-started/installation/), copy the exported script into your site's static assets during the build. For a site that publishes `public/` at the root, run this script with `node copy-widget.mjs` from the site directory.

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

For production, serve both files at a versioned path such as
`/chats/0.19.0/`. Keep your previous path available while rolling out
a new version. Check `window.ReglyphChats.version` after the script loads.

## Add it to your page

Serve the file at `/widget.js` on your site, or change `src` to its actual URL. Add a classic script with a [widget ID](/html-widget/configuration/).

```html
<script
  defer
  src="/widget.js"
  data-widget-id="store"
  data-api="/api/support"
></script>
```

Keep the script in classic mode. It reads its ID from `document.currentScript`, which is unavailable inside a module.

## Verify the result

Compare your page with the [live HTML quick start](/getting-started/html-quick-start/). The launcher should appear in the bottom corner. On first open, look for a session request followed by a history page. No separate stylesheet or React download is required.

If the button is missing, verify that the script URL returns JavaScript and check the console for a [configuration error](/html-widget/configuration/#troubleshooting).
