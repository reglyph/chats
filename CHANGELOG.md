# Changelog

## 0.20.0

[Upgrading from 0.19](https://docs.reglyph.dev/chats/getting-started/installation/#upgrading-from-019)

- `ChatInput` manages its draft when `value` is omitted. Set initial text with
  `defaultValue` or keep using `value` and `onValueChange`. The draft survives
  failed requests. Async handlers can resolve to a server receipt.
  Resetting a form clears the old local draft, files and reply while
  keeping changes made immediately after the reset.
- `MessageList` and `ChatInput` in a shared `ChatContainer` support replies by
  default. The send payload includes `replyToId` for the selected row. Set
  `withReplies={false}` to opt out. Existing `onReply(id)` handlers own the
  selection. Use `onBeforeReply(id, event)` to observe or cancel an action.
- `ChatContainer` accepts `height` and a `conversationId` that resets local state
  when switching threads.
- A rejected send or an unsuccessful native fetch response preserves the
  draft and reply. Duplicate upload IDs identify the file to remove.
  TypeScript checks for missing change handlers on controlled inputs,
  including wrappers using `ComponentProps<typeof ChatInput>`.
- Equivalent ISO representations of an original message's timestamp now
  keep the selected quote. Reply descriptions include sender and time.
  New message announcements include the sender when available.
- Loading an older page with the keyboard keeps focus inside the history.
  The empty composer hints at Alt+↑ when there is room.
- On session expiry the standalone widget can restore unsent text and a
  reply ID once the same viewer regains access to the same conversation.
  A reply selected before any text was typed also survives reconnection.
  Files must be attached again. Reopening and retrying preserve keyboard
  access to the panel.
- Short support panels keep the send action visible with a long reply and
  multiple files. Touch screens have a larger reply target.
- The [local demo](https://github.com/reglyph/chats/tree/master/examples/tanstack-ws)
  runs the README's HTTP component and a two-way TanStack Query chat over
  WebSocket. A [shadcn/ui example](https://github.com/reglyph/chats/tree/master/examples/shadcn)
  uses an application's own Button and theme variables.
- The standalone widget skips queued read receipts for removed messages.
  A failed receipt no longer blocks read updates for later visible messages.
  A `seen` update for the same message clears the error and retry action.
- Protected documents load on request. Image previews load when visible.
  The widget limits simultaneous transfers and releases old cached files.
  Selected files take priority over queued previews. Hidden previews wait
  until visible again, and withdrawing the last message that references
  a file cancels its download.
- Keyboard focus stays in the widget while a file loads and moves to
  **Open** or **Retry download** unless the visitor moved focus elsewhere.
- If a service rejects a reply with attachments, the widget distinguishes
  an unavailable quote from a rejected file. For an ambiguous response,
  **Edit message** restores both so you can choose what to remove.
- The HTTP adapter accepts parameters such as `charset=utf-8` on supported
  download types.
- React `SupportWidget` preserves the focus of a child `ChatInput` on open
  and reopen.

## 0.19.1

- `ChatInput` supports `autoFocus` when a conversation opens or reopens.
  The caret appears without scrolling or highlighting the field. Keyboard
  navigation still shows a focus indicator.
- In the Chats playground, **Back to chats** leaves search unfocused and Tab
  follows the page order. **Focus input on open** controls whether selecting
  a conversation focuses the message field.

## 0.19.0

Build conversations and inboxes in React or embed a support chat on a plain HTML page.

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
