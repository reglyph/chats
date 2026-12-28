---
title: Support widget
description: Open a working React conversation from a floating support button and preserve its draft between visits.
---

Wrap the [HTTP quick start chat](/getting-started/react-quick-start/#connect-your-backend) in
[SupportWidget](/components/support-widget/). Your app controls visibility
and the unread count. For plain HTML, use the [standalone script](/getting-started/html-quick-start/).

## Open a React support panel

```tsx title="Help.tsx"
import { useState } from 'react';
import { SupportWidget } from '@reglyph/chats';
import { Chat } from './Chat.js';

export function Help({ unread }: { unread: number }) {
  const [open, setOpen] = useState(false);
  return (
    <SupportWidget open={open} onOpenChange={setOpen} unreadCount={unread}>
      <Chat />
    </SupportWidget>
  );
}
```

Save the [HTTP component](/getting-started/react-quick-start/#connect-your-backend)
as `Chat.tsx` next to `Help.tsx` and render `<Help unread={0} />` near your
app root. The example uses the same `POST /api/messages` endpoint as the
React quick start. Remove `height={420}` from the inner `ChatContainer`
to fill the panel. Set `--rg-widget-height` on `SupportWidget` to resize it.

Press **Escape** in the message field to minimize the panel and restore
launcher focus. From the history, the first **Escape** returns to the
composer when available. Children stay mounted, so the draft survives reopening.

The panel takes focus when it opens unless a child already has focus.
To focus the message field on each open, pass `open` into your chat component
and use `autoFocus={open}` on [ChatInput](/components/chat-input/).

## Add a custom launcher

Pass `renderLauncher` to `SupportWidget`. Spread `buttonProps` to preserve
the ref, accessible label and keyboard behavior.

```tsx
import { SupportWidget, type LauncherRenderProps } from '@reglyph/chats';

function renderLauncher({ buttonProps, open }: LauncherRenderProps) {
  const label = open ? 'Minimize' : 'Support';
  return <button {...buttonProps}>{label}</button>;
}

<SupportWidget
  open={open}
  onOpenChange={setOpen}
  unreadCount={unread}
  renderLauncher={renderLauncher}
>
  <Chat />
</SupportWidget>;
```

## Connect a service

When you [connect an API](/guides/connecting-your-api/), mark messages as
read only while the panel and tab are visible and the
[history is at the end](/guides/message-history/#track-read-position).
Unmount the conversation and clear user data on sign-out.
