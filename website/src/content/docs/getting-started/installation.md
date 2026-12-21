---
title: Installation
description: Install Reglyph Chats from npm or a local archive and load its default styles in a React app.
---

These guides target `@reglyph/chats` 0.19.x. Check the [npm package](https://www.npmjs.com/package/@reglyph/chats)
for available versions. Once 0.19.0 is published, install it in your React app.

```sh
npm install @reglyph/chats@^0.19.0
```

For unreleased changes, use the local archive below. You can also try
the [playground](/playground/) in your browser.

## Build the package

Use Node.js 22.17.0, the version pinned in `.nvmrc`, or a version supported
by the repository's `package.json`. Run these commands at the repository root.

```sh
npm ci
npm run build
npm pack
```

The build produces the React entry, TypeScript declarations, `styles.css`
and `widget.js` in `dist/`. The final command prints the name of the
`.tgz` archive.

## Install in your React app

Use matching versions of `react` and `react-dom`. The repository tests
18.3.1 and 19.1.0. Copy the archive into your app directory and install it
there. Substitute the filename printed by `npm pack` if it differs.

```sh
npm install ./reglyph-chats-0.19.0.tgz
```

Import the default stylesheet once in the app entry point.

```tsx
import '@reglyph/chats/styles.css';
```

You can skip that import when using [your own styles](/customization/unstyled-mode/).
Next, [render a conversation](/getting-started/react-quick-start/).

## Try the repository examples

Run these commands individually at the repository root after `npm ci`.

| Command        | What opens                                                                                  |
| -------------- | ------------------------------------------------------------------------------------------- |
| `npm run dev`  | The local playground with a JSX editor and sample messages                                  |
| `npm run demo` | The playground and an in-memory API for [two browser windows](/guides/connecting-your-api/) |
| `npm start`    | The Storybook component catalog on port 6006                                                |

For a site without React, the [HTML quick start](/getting-started/html-quick-start/)
uses the built `widget.js` file with your API or adapter.
