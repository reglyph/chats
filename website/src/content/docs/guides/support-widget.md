---
title: Support widget
description: Open a working React conversation from a floating support button and preserve its draft between visits.
---

For a React app, combine the [quick start chat](/getting-started/react-quick-start/)
with a launcher that your app controls. If you only need to test the separate
script on a plain page, use the [HTML widget preview](/getting-started/html-quick-start/).

## Open a React support panel

Use [SupportWidget](/components/support-widget/) to keep the host page
interactive while the panel is open. It handles Escape and focus restoration.
Your app controls visibility and the unread count.

```tsx title="Help.tsx"
import { useState } from 'react';
import { SupportWidget } from '@reglyph/chats';
import { Chat } from './Chat';

export function Help({ unread }: { unread: number }) {
  const [open, setOpen] = useState(false);
  return (
    <SupportWidget open={open} onOpenChange={setOpen} unreadCount={unread}>
      <Chat />
    </SupportWidget>
  );
}
```

## Add a custom launcher

Spread the launcher props onto your button to preserve keyboard behavior
and focus restoration. The page stays interactive while the panel is open.

```tsx title="Support.tsx"
import { useState } from 'react';
import { SupportWidget } from '@reglyph/chats';
import { Chat } from './Chat';

export function Support() {
  const [open, setOpen] = useState(false);

  return (
    <SupportWidget
      open={open}
      onOpenChange={setOpen}
      renderLauncher={({ buttonProps }) => (
        <button {...buttonProps} style={{ width: 96, borderRadius: 24 }}>
          {open ? 'Minimize' : 'Support'}
        </button>
      )}
    >
      <Chat />
    </SupportWidget>
  );
}
```

Render `<Support />` once near the root of your app, outside other forms.
Open **Support**, type a draft, press **Escape** and open the panel again.
The text should still be there. Reloading clears the local example.

## Connect a service

When you [connect an API](/guides/connecting-your-api/), track whether the
panel is visible. Use `onOpenChange` to account for keyboard dismissal. Only mark an incoming
message as read when the panel and tab are visible and the
[history is at the end](/guides/message-history/#track-read-position).
