---
title: Migration
description: Upgrade from 0.2.0 to 0.19.x and update imports, message types and send callbacks.
---

## Upgrade from 0.2.0

Check the [React and Node.js requirements](/getting-started/installation/),
then upgrade the package in your app.

```sh
npm install @reglyph/chats@0.19
```

Import components and types from the ESM entry `@reglyph/chats`. Replace
deep imports from `dist/`. The built-in theme now requires an explicit
stylesheet import in your app entry.

```tsx
import '@reglyph/chats/styles.css';
```

[ChatContainer](/components/chat-container/) scopes the theme. For standalone
parts, put `data-rg-theme="light"` or `data-rg-theme="dark"` on a wrapper.
Both `Message.Sender` and `MessageSender` remain available, as do
`Message.Body` and `MessageBody`.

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

## Add the standalone widget

The [HTML script](/html-widget/installation/) is a separate entry point,
`@reglyph/chats/widget.js`. For automatic mounting, provide both
`data-widget-id` and `data-api`. For a custom backend, [mount with an adapter](/html-widget/javascript-api/).
Call `destroy()` on sign-out.

See the [changelog](/changelog/) for the full list of changes.
