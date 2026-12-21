---
title: Migration
description: Update styles, message types and custom renderers when moving from 0.2.0 to 0.19.x.
---

These steps cover the move from `0.2.0` to [0.19.x](/getting-started/installation/). Check the
[changelog](/changelog/) for recent changes.

## Check the runtime and imports

Use matching versions of React and React DOM (`^18.3.1` or `^19.1.0`).
Import components and types from `@reglyph/chats` in an ES module.
Replace deep imports from `dist/` with the root export. Use
`@reglyph/chats/styles.css` for styles and copy the exported
`@reglyph/chats/widget.js` asset for a plain HTML page.
The HTTP demo and its client live only in the repository.

## Replace a development preview tag

Version 0.2.0 had no standalone script. Keep a working contact link on
the host page so you can disable the tag during a rollback.

If you used the single-script preview, add `data-api` to connect a
[compatible service](/html-widget/configuration/) or switch to
[manual mounting](/html-widget/javascript-api/). Focus moves to the panel
on open. Use `destroy()` on sign-out to clear the visitor's session.

## Load the theme explicitly

Version 0.2.0 included its styles automatically. To keep the default theme,
add this import once to your app entry.

```tsx
import '@reglyph/chats/styles.css';
```

[ChatContainer](/components/chat-container/) scopes the tokens with
`data-rg-theme`. For standalone parts, put `data-rg-theme="light"` or
`data-rg-theme="dark"` on a wrapper. Skip the stylesheet if your app
[provides all styles](/customization/unstyled-mode/).

Both `Message.Sender` and `MessageSender` remain available. The same
applies to `Message.Body` and `MessageBody`.

## Update message types

`ChatMessage` is now a discriminated union. Replace an interface extending
`ChatMessage` with an intersection to keep your additional fields.

```ts
import type { ChatMessage } from '@reglyph/chats';

type OrderMessage = ChatMessage & { orderId?: string };

function canRetry(message: OrderMessage) {
  return (
    message.type === 'outgoing' &&
    message.delivery === 'failed' &&
    message.retryable !== false
  );
}
```

Only outgoing rows accept `delivery` and `retryable`. Keep `id` stable
across retries and acknowledgments, and use ISO timestamps with a time zone.

## Check custom renderers

The built-in metadata now includes the delivery label when one is present.
If you show your own receipt, check for duplicate status text. To replace
just the bubble content, use [renderBody](/components/message-list/)
so the list can still render the timestamp and actions.

## Check send callbacks

[ChatInput](/components/chat-input/) now waits for an asynchronous `onSend`.
Return or resolve `false` to keep the draft. Return `true` or nothing to
accept it. If a callback returns a message ID or API response, wrap the
call and return the acceptance decision explicitly.

## Try long histories

[MessageList](/components/message-list/) keeps all rows mounted by default.
Pass immutable messages and reuse unchanged rows. If you enable `virtualize`,
keep persistent row state in your app and test keyboard navigation. Browser
search and screen readers can only reach the mounted rows.

## Verify the migration

Check both themes, try a failed send and load an older page. In the
repository, `scripts/package/legacy.tsx` exercises both forms of the message
parts. With Playwright's Chromium installed, run the same example against
the published version (`--legacy`) and the local archive from the repository
root.

```sh
npm run build
npm run test:package -- --legacy
npm run test:package
```
