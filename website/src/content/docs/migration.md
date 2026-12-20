---
title: Migration
description: Update styles, message types and custom renderers when moving from 0.2.0 to the development build.
---

These steps cover the move from the published `0.2.0` package to the
[current development archive](/getting-started/installation/). Check the
[changelog](/changelog/) for recent changes.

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
