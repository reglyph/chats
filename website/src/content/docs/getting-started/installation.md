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
Follow the [React quick start](/getting-started/react-quick-start/) to send a message.

## Upgrading from 0.19

Start with your existing controlled input and send handler. The main visible
change in 0.20 is that a `MessageList` paired with a `ChatInput` in the same
`ChatContainer` offers replies by default.

1. **Check your API first.** If the server ignores `replyToId`, use
   `<MessageList messages={messages} withReplies={false} />` until it can
   save and return the quote. For a text-only composer, send `text` and
   `replyToId` to the API. Upload [local files](/guides/attachments/) separately.
   An existing `onReply(id)` still replaces selection. Use `onBeforeReply`
   to observe it while keeping the built-in behavior.
2. **Choose who clears the draft.** Keep `value`, `onValueChange` and your
   success callback to manage the text yourself. To switch to a local
   draft, remove those two props and the manual reset. Use `defaultValue`
   for initial text. Omit `replyTo` entirely for built-in selection.
   Passing `replyTo={undefined}` keeps the selection under your control.
   [Check any input wrappers](/components/chat-input/#updating-a-wrapper-from-019).
3. **Test a failed send.** Return the request Promise, check `response.ok`
   and throw on error. The text and selected quote should survive a failed
   request. After a successful retry, verify there is one saved message.
4. **Switch conversations.** Set `conversationId={activeId}` to reset local
   state between threads. If you need drafts to survive a switch, store them
   by conversation ID in your app. Existing `style={{ height: 420 }}` still
   works. You can also use `height={420}`.

See the [changelog](/changelog/) for the standalone widget changes.
