# Separator

Marks a day change or the start of unread messages.

## Usage

```tsx
import { Separator } from '@reglyph/chats';

<Separator>New messages</Separator>;
```

Place it between groups. In [MessageList](../MessageList/README.md), use `formatDay` for dates or `separatorBefore` for a single boundary.

## API Reference

The ref and native attributes go to `<div>`. The lines on either side are decorative.

| Prop        | Type            | Default | Description                                   |
| ----------- | --------------- | ------- | --------------------------------------------- |
| `children`  | `ReactNode`     | —       | Visible text or a formatted `<time>` element. |
| `className` | `string`        | —       | Extra classes on the divider.                 |
| `style`     | `CSSProperties` | —       | Inline styles for the divider.                |
