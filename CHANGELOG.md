# Changelog

## Unreleased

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
