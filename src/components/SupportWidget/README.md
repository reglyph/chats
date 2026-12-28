# SupportWidget

Opens a nonmodal React support panel and keeps its conversation mounted while minimized.

## Usage

```tsx
import { useState, type ReactNode } from 'react';
import { SupportWidget } from '@reglyph/chats';

export function Help({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <SupportWidget open={open} onOpenChange={setOpen}>
      {children}
    </SupportWidget>
  );
}
```

Pass a [ChatContainer](../ChatContainer/README.md) as the child. Escape in
the composer minimizes the panel and restores launcher focus. From the
history, Escape first returns to the composer when available. Press it
again to minimize. Keep receiving updates while minimized.

Opening the panel focuses it unless a child already has focus. To start
typing on each open, pass the same `open` value to
[ChatInput](../ChatInput/README.md) as `autoFocus={open}`. The input stays
mounted while minimized, so a constant `autoFocus` only runs on mount.

In the **Unread** example, press Escape in the composer or choose
**Minimize support** to see three unread messages on the launcher.

## Panel size

Set `--rg-widget-width` and `--rg-widget-height` on the widget to change
the preferred size of 360 by 500 pixels. Leave the child ChatContainer's
height unset so it can fill the space as the panel shrinks.

```css
.support {
  --rg-widget-width: 400px;
  --rg-widget-height: 560px;
}
```

Pass `className="support"` to `SupportWidget` to apply these rules.

## Small screens

The floating panel follows the visible viewport while the software keyboard
is open. In a short panel, long drafts scroll inside the field and the file
tray stays scrollable. Set `--rg-widget-inset` and `--rg-widget-gap` to
override the adaptive margins and launcher spacing. Embedded panels keep
the host's positioning.

## Custom launcher

Spread `buttonProps` to preserve the ref, accessible name and keyboard behavior.

```tsx
import { SupportWidget, type LauncherRenderProps } from '@reglyph/chats';

function renderLauncher({ buttonProps, open }: LauncherRenderProps) {
  const label = open ? 'Minimize support' : 'Open support';
  return <button {...buttonProps}>{label}</button>;
}

<SupportWidget
  open={open}
  onOpenChange={setOpen}
  unreadCount={unread}
  renderLauncher={renderLauncher}
>
  {conversation}
</SupportWidget>;
```

## API Reference

The ref and native attributes go to the outer `<div>`. The [connected example](../../../website/playground/src/components/WidgetPreview/WidgetPreview.tsx) shows the widget next to a host form.

| Prop             | Type                                        | Default      | Description                                                      |
| ---------------- | ------------------------------------------- | ------------ | ---------------------------------------------------------------- |
| `open`           | `boolean`                                   | **Required** | Controls panel visibility.                                       |
| `onOpenChange`   | `(open: boolean) => void`                   | **Required** | Requests a change from the launcher or Escape.                   |
| `children`       | `ReactNode`                                 | —            | Conversation displayed in the panel.                             |
| `unreadCount`    | `number`                                    | `0`          | Shows a badge while minimized, capped visually at 99+.           |
| `embedded`       | `boolean`                                   | `false`      | Positions the widget inside the nearest positioned ancestor.     |
| `theme`          | `"light" \| "dark"`                         | `"light"`    | Theme inherited by the conversation.                             |
| `accent`         | `ChatAccent`                                | Theme colors | A color preset shared with ChatContainer.                        |
| `style`          | `ChatContainerProps["style"]`               | —            | Overrides dimensions and `--rg-widget-*` tokens.                 |
| `labels`         | `Partial<SupportWidgetLabels>`              | English      | Overrides launcher, panel and unread text.                       |
| `renderLauncher` | `(props: LauncherRenderProps) => ReactNode` | Button       | Receives `buttonProps`, `open`, `unreadCount` and `defaultNode`. |
