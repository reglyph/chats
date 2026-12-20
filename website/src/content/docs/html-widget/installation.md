---
title: Installation
description: Load the standalone support panel on a plain HTML page and verify the build.
---

The standalone script adds a **Support** button to an existing page. It bundles React, the panel styles and the icon. The page needs no package manager or build tools.

:::caution[Prototype]
This build opens and closes a preview panel. It has no message composer, history, authentication or chat service. For a working conversation, start with the [React quick start](/getting-started/react-quick-start/).
:::

## Choose a source

### From the repository

Install the dependencies and build only the widget at the repository root.

```sh
npm ci
npm run build:widget
```

The output is `dist/widget.js`. The full `npm run build` command also creates this file. Open `examples/plain-html/index.html` to try the local build.

### From the installed package

If you already [installed the archive](/getting-started/installation/), copy the exported script into your site's static assets during the build. For a site that publishes `public/` at the root, run this script with `node copy-widget.mjs` from the site directory.

```js title="copy-widget.mjs"
import { copyFile, mkdir } from 'node:fs/promises';

const source = new URL(import.meta.resolve('@reglyph/chats/widget.js'));
await mkdir('public', { recursive: true });
await copyFile(source, 'public/widget.js');
```

## Add it to your page

Serve the file at `/widget.js` on your site, or change `src` to its actual URL. Add a classic script with a [widget ID](/html-widget/configuration/).

```html
<script defer src="/widget.js" data-widget-id="store"></script>
```

Keep the script in classic mode. It reads its ID from `document.currentScript`, which is unavailable inside a module.

## Verify the result

Compare your page with the [live HTML quick start](/getting-started/html-quick-start/). The launcher should appear in the bottom corner. The panel loads from the script alone, so opening it should trigger no additional requests for images or styles.

If the button is missing, verify that the script URL returns JavaScript and check the console for a [configuration error](/html-widget/configuration/#troubleshooting).
