# ChatScrollbar

A keyboard-focusable scrolling region for custom message layouts.

## Usage

The scrollbar floats over the right edge when you hover over a scrollable
conversation. Drag the thumb or click the track to move. The scrollbar fades
out when the pointer leaves and never reserves space for itself.

```tsx
import { ChatScrollbar } from '@reglyph/chats';

<ChatScrollbar aria-label="Order updates" style={{ maxHeight: 320 }}>
  {updates}
</ChatScrollbar>;
```

Constrain the height so content can scroll. [MessageList](../MessageList/README.md) already includes this viewport and manages the reading position.

## Visibility and styling

Set `withScrollbar={false}` on [ChatContainer](../ChatContainer/README.md) to
hide scrollbars throughout a chat. Set it directly on `MessageList`,
`DialogList` or `ChatScrollbar` to override the parent setting. Wheel, touch,
keyboard and programmatic scrolling keep working in both modes.

```tsx
<ChatScrollbar
  withScrollbar
  style={{
    'maxHeight': 320,
    '--rg-scrollbar-width': '6px',
    '--rg-scrollbar-thumb': '#64748b80',
    '--rg-scrollbar-thumb-hover': '#64748b',
    '--rg-scrollbar-track': '#64748b12',
  }}
>
  {updates}
</ChatScrollbar>
```

Set the same variables on the container to style all its scrollable lists.
The default thumb uses the text color at 30% opacity and 50% on hover.
The track is transparent. To change only the dimensions, start with the
default values below.

```css
.rg-chat-container {
  --rg-scrollbar-width: 5px;
  --rg-scrollbar-inset: 3px;
  --rg-scrollbar-radius: 999px;
  --rg-scrollbar-min-size: 28px;
}
```

## API Reference

The ref and native attributes go to the scrollable `<div role="region">`.

| Prop            | Type                             | Default                     | Description                                         |
| --------------- | -------------------------------- | --------------------------- | --------------------------------------------------- |
| `children`      | `ReactNode`                      | —                           | Scrollable content.                                 |
| `withScrollbar` | `boolean`                        | Inherited, otherwise `true` | Reveal the overlay on hover when content overflows. |
| `aria-label`    | `string`                         | `"Messages"`                | Accessible name for the region.                     |
| `tabIndex`      | `number`                         | `0`                         | Allows keyboard users to focus the viewport.        |
| `onScroll`      | `UIEventHandler<HTMLDivElement>` | —                           | Receives native scrolling updates.                  |
| `style`         | `ChatScrollbarProps["style"]`    | —                           | Set dimensions and `--rg-scrollbar-*` variables.    |
