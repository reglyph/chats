# Changelog

## 0.19.0

This release adds complete conversations and inboxes to the original
`Message` components. You can also embed a support chat on a plain HTML page.

### Upgrading from 0.2.0

- Import `@reglyph/chats/styles.css` once to load the built-in themes.
  Previous versions loaded styles with the JavaScript entry.
- Use the ESM entry `@reglyph/chats` for React components and types.
  Replace deep imports from `dist/`. Both `Message.Sender` and `Message.Body`
  and their named exports remain available.
- Use matching versions of `react` and `react-dom` in `^18.3.1` or `^19.1.0`.
  See the [migration guide](https://docs.reglyph.dev/chats/migration/) for
  theme scoping, imports and examples.

### React

- Compose a conversation with `ChatContainer`, `ChatHeader`, `MessageList`
  and `ChatInput`. Your app controls the messages, drafts, uploads and delivery.
- Group messages by sender and day, display read receipts, load older pages
  and restore a saved scroll position. Enable `virtualize` for long histories
  when off-screen rows can unmount.
- Reply to messages, preview photo groups and attach files by picker, paste
  or drop. `onSend` accepts an asynchronous result. Return `false` to keep
  the draft and file selection.
- Build a searchable inbox with `ChatSidebar`, `DialogList` and `DialogCard`.
  Use `SupportWidget` for a nonmodal panel that keeps the conversation
  mounted when minimized.
- Set themes, accents, locale, time zone and animation per chat. Share
  date and motion settings through `ChatProvider`. Customize styles with CSS
  variables or bring your own stylesheet.
- Navigate from the composer to replies with **Alt+↑** and return with
  **Escape**. Nested panels keep keyboard navigation within the active chat.

### Standalone widget

- Load `@reglyph/chats/widget.js` as a classic script with `data-widget-id`
  and `data-api`. The script bundles React and styles. Distribute
  `THIRD_PARTY_NOTICES.txt` alongside self-hosted copies.
- Use the [built-in HTTP adapter](https://github.com/reglyph/chats/blob/master/website/src/content/docs/html-widget/http-api.md)
  or provide a typed `SupportAdapter`. The widget handles history, replies,
  file transfers, delivery updates and unread counts.
- Polling pauses in hidden tabs without consuming scheduled retries. Read
  receipts wait for the current end of the conversation to become visible.
- Use `window.ReglyphChats` to mount a widget, change its appearance or
  destroy it on sign-out. See the [JavaScript API](https://docs.reglyph.dev/chats/html-widget/javascript-api/).
