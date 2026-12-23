---
title: Migration
description: Keep your 0.2.0 message components when upgrading to 0.19.x and opt into a managed conversation layout.
---

## Upgrade from 0.2.0

The three exports from 0.2.0, `Message`, `MessageSender` and `MessageBody`,
still work. You can also keep using `Message.Sender` and `Message.Body`.
Check the [React and Node.js requirements](/getting-started/installation/),
then upgrade the package.

```sh
npm install @reglyph/chats@0.19
```

Import components from the ESM package root. Replace deep imports from
`dist/`. Version 0.2.0 loaded styles automatically. For the built-in
theme in 0.19.x, import the stylesheet once in your app and set
`data-rg-theme` on a wrapper around standalone messages.

```tsx
import { Message, MessageBody, MessageSender } from '@reglyph/chats';
import '@reglyph/chats/styles.css';

export function Conversation() {
  return (
    <div data-rg-theme="light">
      <Message type="incoming">
        <Message.Sender name="Alex" />
        <Message.Body>Order ready?</Message.Body>
      </Message>
      <Message type="outgoing">
        <MessageSender name="Support" />
        <MessageBody>Yes, ready for pickup.</MessageBody>
      </Message>
    </div>
  );
}
```

Use `data-rg-theme="dark"` for dark mode. If you already provide all the
styles, follow the [unstyled guide](/customization/unstyled-mode/).
Check any custom selectors against the new markup. `className` now
preserves the built-in message classes, and `type="system"` centers a notice.

## Add a conversation layout

The [React quick start](/getting-started/react-quick-start/) combines
`ChatContainer`, `MessageList` and `ChatInput`. These components are optional.
`ChatContainer` sets the theme on the panel, so you can remove the wrapper
from the example above when using it.

### Update message types

`MessageList` takes an array of `ChatMessage` values. If you used an earlier
preview, replace any interface extending `ChatMessage` with an intersection.
This keeps custom fields on each member of the union.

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

### Check custom renderers

The built-in metadata includes the delivery label when one is present.
If you show your own receipt, check for duplicate status text. To replace
just the bubble content, use [renderBody](/components/message-list/)
so the list can still render the timestamp and actions.

### Check send callbacks

[ChatInput](/components/chat-input/) waits for an asynchronous `onSend`.
Return or resolve `false` to keep the draft. Return `true` or nothing to
accept it. Clear the controlled text in your app on acceptance.
If a callback returns a message ID or API response, wrap the
call and return the acceptance decision explicitly.

### Try long histories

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
