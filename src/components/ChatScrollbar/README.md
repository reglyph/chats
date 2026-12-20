# ChatScrollbar

A keyboard-focusable scrolling region for custom message layouts.

## Usage

```tsx
import { ChatScrollbar } from '@reglyph/chats';

<ChatScrollbar aria-label="Order updates" style={{ maxHeight: 320 }}>
  {updates}
</ChatScrollbar>;
```

Constrain the height so content can scroll. [MessageList](../MessageList/README.md) already includes this viewport and manages the reading position.

## API Reference

The ref and native attributes go to the scrollable `<div role="region">`.

| Prop         | Type                             | Default      | Description                                  |
| ------------ | -------------------------------- | ------------ | -------------------------------------------- |
| `children`   | `ReactNode`                      | —            | Scrollable content.                          |
| `aria-label` | `string`                         | `"Messages"` | Accessible name for the region.              |
| `tabIndex`   | `number`                         | `0`          | Allows keyboard users to focus the viewport. |
| `onScroll`   | `UIEventHandler<HTMLDivElement>` | —            | Receives native scrolling updates.           |
| `style`      | `CSSProperties`                  | —            | Set the viewport height or maximum height.   |
