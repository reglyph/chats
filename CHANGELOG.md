# Changelog

## Unreleased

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
  The React entry still makes no requests. The single-script preview remains
  an isolated lifecycle example.
