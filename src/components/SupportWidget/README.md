# SupportWidget

Control a nonmodal React support panel with `open` and `onOpenChange`.
The launcher requests a change. The parent decides whether to apply it.
The component owns focus and placement. Your application supplies the
conversation, unread count and transport.

```tsx
import { useState, type ReactNode } from 'react';
import { SupportWidget } from '@reglyph/chats';
import '@reglyph/chats/styles.css';

export function Help({
  children,
  count,
}: {
  children: ReactNode;
  count: number;
}) {
  const [open, setOpen] = useState(false);
  return (
    <SupportWidget
      open={open}
      onOpenChange={setOpen}
      unreadCount={count}
      theme="dark"
      accent="mint"
      renderLauncher={({ buttonProps, open }) => (
        <button {...buttonProps}>{open ? 'Minimize' : 'Get help'}</button>
      )}
      labels={{ open: 'Get help', minimize: 'Minimize' }}
    >
      {children}
    </SupportWidget>
  );
}
```

Pass a [ChatContainer](../ChatContainer/README.md) with a header, message
list and editor. It inherits the widget’s preset unless overridden.
The widget defaults to the light theme, a fixed position and zero unread
messages. Set `embedded` to position it inside a positioned ancestor.
Set `--rg-widget-width`, `--rg-widget-height`, `--rg-widget-inset` or
`--rg-widget-z-index` through the root `style`. The ref targets that div.

- Opening focuses the panel. Escape inside the widget requests dismissal
  unless canceled or composing. Closing returns focus to the launcher if
  the user has not already moved to another host control.
- Preserve `buttonProps` including the ref, type, accessible label, expanded
  state, target and click handler. The default launcher shows up to “99+”
  while its accessible name includes the full count. Override `labels` to
  translate the panel, launcher and unread description.
- Closing hides the panel and keeps its children mounted. Keep receiving
  updates while minimized. Mark a conversation read only when the panel,
  page and latest message are visible. Clear all session data on sign-out.
- The React components use scoped classes in the host DOM. Check host rules
  that target every button or input. The standalone script is a separate
  lifecycle prototype.

Try the [connected example](../../../examples/playground/WidgetPreview.tsx)
next to a host form or the [archive consumer](../../../scripts/package/consumer.tsx)
next to an independent inbox.
