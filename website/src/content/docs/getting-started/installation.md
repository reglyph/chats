---
title: Installation
description: Install @reglyph/chats from npm and choose the React, CSS or standalone widget entry point.
---

Run this in your application directory.

```sh
npm install @reglyph/chats
```

## Requirements

- **Node.js** `^20.19.0`, `^22.13.0` or `>=24.0.0`.
- **React apps** need matching `react` and `react-dom` versions in `^18.3.1` or `^19.1.0`.
  Use an ESM bundler with CSS support. The package includes TypeScript declarations.
- **Plain HTML** pages can load the [standalone widget](/html-widget/installation/).
  The script includes React and its own styles.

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
Follow the [React quick start](/getting-started/react-quick-start/) to send a message,
or [migrate from 0.2.0](/migration/) if you're upgrading.
