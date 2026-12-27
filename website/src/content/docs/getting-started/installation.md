---
title: Installation
description: Install @reglyph/chats, import the React components and CSS, or embed the standalone widget.
---

Install `@reglyph/chats` in your app directory. The package includes the
React components, TypeScript declarations and a standalone HTML widget.

```sh
npm install @reglyph/chats
```

## Requirements

- **Node.js** `^20.19.0`, `^22.13.0` or `>=24.0.0`.
- **React apps** need matching `react` and `react-dom` versions in `^18.3.1` or `^19.1.0`.
  Use an ESM bundler with CSS support.
- **Plain HTML** pages can load the [standalone widget](/html-widget/installation/).
  It bundles React and its styles. Serve the host page over HTTPS or use localhost
  during development so that the widget can send messages.

## React imports

Import components and types from the package root. Load the stylesheet
once in your app entry point for the built-in light and dark themes.

```tsx
import {
  ChatContainer,
  ChatInput,
  MessageList,
  type ChatMessage,
} from '@reglyph/chats';
import '@reglyph/chats/styles.css';
```

Skip the CSS import for [unstyled mode](/customization/unstyled-mode/).
[Send your first message](/getting-started/react-quick-start/) in a single tab
or browse the [exports and types](/guides/api-reference/).

## Standalone widget

For a plain HTML page, [copy the widget and notices](/html-widget/installation/#copy-the-widget)
to your static assets. Follow the [HTML quick start](/getting-started/html-quick-start/)
to add the script tag and connect your support API.
