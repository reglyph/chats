# Changelog

## 0.19.0 (unreleased)

Upgrading from 0.2.0? Import `@reglyph/chats/styles.css` once and review
the [migration guide](https://docs.reglyph.dev/chats/migration/).
The React entry is ESM. The standalone widget is a separate classic script.
The package includes third-party notices for self-hosted copies.

### Installation and verification

- Added clean React 18 and 19 installation checks that compile and run
  the README chat from the packed archive.
- Added a release rehearsal, gzip budgets, widget teardown measurements
  and keyboard, announcement and contrast checks for both themes.

### Standalone support widget

- Replaced the launcher preview with a full chat. Automatic tags now need
  `data-api` alongside `data-widget-id`. The first open connects to the API.
- Added manual mounting with a typed `SupportAdapter`, file transfers, quoted
  replies, unread counts, session recovery and appearance updates. Call
  `destroy()` before signing another user in.
- Added single-tag and custom-adapter examples to `npm run demo`. The
  standalone script supports nonce-based styles and scoped CSS parts.

### Chat components and performance

- Fixed retry and history actions under captionless albums, ambiguous file
  drops and errors hidden outside the attachment tray. The single-file
  picker rejects batches and shows its actual limit.
- `ChatInput.onSend` accepts a boolean, void or a Promise of either. Returning
  or resolving `false` keeps the draft. Wrap callbacks that previously returned
  unrelated values to match the stricter TypeScript contract.
- Reused unchanged rows, date formatting and dialog cards. Added opt-in
  `MessageList virtualize`, faster scroll anchor lookup and a production
  benchmark. Fixed scroll and announcement races around incoming messages.
- Added `locale` to chat settings. Improved keyboard focus, nested Escape
  handling and support for `hidden` and `--rg-*` list styles.
- Split the ESM distribution into modules so consumers can drop unused
  components. Import through the same public package entry points.

### Chat settings and playground

- Tab reaches inbox search and skips conversation rows in a searchable
  sidebar. Use the arrow keys to browse results and Enter to open a chat.
- The composer and search field show a thin underline for keyboard focus.
  With a composer in the same panel, Tab skips the history and repeated
  Reply buttons. Alt+↑ reaches replies and Escape returns to the draft.
- Added `ChatProvider` and panel overrides for `timeZone`, `dateSeparators`
  and `messageAnimation`. Times use the client clock by default. Hover over
  a timestamp to read the date, time and zone.
- Day separators now default to Today, Yesterday and older calendar dates.
  Select `"date"` or `false` to change the behavior.
- New messages can fade, slide or scale into view. Animations respect reduced
  motion. Disabled composers appear dimmed. Keyboard focus stays visible
  inside controls without changing the layout.
- Fixed scroll restoration when several images in one message finish loading.
- Added the **Chats** playground with search, separate drafts, conversation
  actions and a compact mobile layout.

### Overlay scrollbars

- Scrollable histories and dialog lists show a draggable thumb on hover.
  The overlay takes no space in the layout. Use `withScrollbar={false}` on
  `ChatContainer`, `MessageList`, `DialogList` or `ChatScrollbar` to hide it.
- Customize the thumb, track, radius, inset and minimum size with CSS variables.
  `--rg-scrollbar-width` now accepts a CSS length and defaults to `5px`.

### Multiple attachments

- Added `withAttachments` to `ChatInput` for file selection, paste and drop.
  The built-in picker returns `files`. Controlled uploads return `attachmentIds`.
- `MessageList` groups photos into a mosaic with a keyboard-accessible popup
  and displays downloads for documents. Both HTTP examples support mixed
  messages, per-file retries and deletion. Single-file integrations still work.
- The playground opens settings and source code in nonmodal popups.

### Inbox and React support

- Added `ChatSidebar`, `DialogList`, `DialogCard`, `Search` and `Status`.
  The agent example preserves drafts, quotes, files, scroll positions and
  unread messages across conversations and restores keyboard focus on Back.
- Added `SupportWidget` and `AvatarGroup`. The host controls visibility,
  launcher content, unread counts and the conversation. The nonmodal panel
  preserves drafts on minimize and handles Escape locally.
- Added seven paired accent presets, `MessageAnchor`, `initialAnchor` and
  `onAnchorChange`. Stable list props now skip redundant row rendering.
- The reference client reports a lost acknowledgment as `unknown`, even
  for an idempotent API. Retry for an unknown row requires explicit
  `retryable: true` and a handler. Confirmed rejections still use `failed`.
- Added a declaration for the explicit CSS import in strict TypeScript
  projects. The React package keeps its existing entry points. The demo
  includes a separate nested build for the local Reglyph landing page.

### Replies and attachments

- Added controlled replies and an optional single-file picker to `ChatInput`.
  The host supplies limits, upload state and actions. Existing text-only
  sends still pass `{ text }`.
- Added replaceable quotes, reply buttons and image and file cards to
  `MessageList`. A deleted original renders a neutral placeholder.
  Supply `trustedAttachmentOrigins` to allow specific HTTPS file origins.
- Added authenticated multipart transfers, an alternate upload protocol,
  failure simulation and a custom uploader to the local
  [HTTP demo](README.md#reply-and-send-a-file).
- Removed stale quote text before custom renderers run. Returning to a
  conversation cancels obsolete navigation. Editing a rejected quote
  preserves host file links.

### Conversation history

- Added `Loader`, `MessageGroup`, `Separator`, `TypingIndicator` and
  `ChatScrollbar`. All five support refs, native attributes and scoped styles.
- Added controlled history, delivery, recovery and read-position callbacks
  to `MessageList`. Incoming messages share author details within each group.
  The list uses native scrolling and reserves space for unsized media.
- Changed `ChatMessage` from an interface to a union that restricts delivery
  to outgoing messages. Use a type intersection to extend it. Prefer
  `renderBody` to preserve the built-in timestamp, delivery and retry controls.
- Added a repository-only [HTTP playground](README.md#exchange-messages-over-http)
  with two API formats, in-memory history and repeatable send failures.
  The React entry still makes no requests.
