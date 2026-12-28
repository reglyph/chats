# TypingIndicator

Announces typing activity without moving the message history.

## Usage

```tsx
import { TypingIndicator } from '@reglyph/chats';

<TypingIndicator>{typing && 'Alex is typing…'}</TypingIndicator>;
```

Keep the indicator mounted outside the message list. Clear its content when typing stops to reserve the same space.

## API Reference

The ref and native attributes go to `<div role="status">`.

| Prop          | Type                           | Default | Description                                  |
| ------------- | ------------------------------ | ------- | -------------------------------------------- |
| `children`    | `ReactNode`                    | —       | Activity text supplied by your app.          |
| `aria-atomic` | `boolean \| "true" \| "false"` | `true`  | Announces the entire status when it changes. |
| `className`   | `string`                       | —       | Extra classes on the status.                 |
