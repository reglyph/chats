# Changelog

## Unreleased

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
