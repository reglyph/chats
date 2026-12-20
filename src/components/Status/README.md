# Status

Pairs a presence indicator with an accessible text label.

## Usage

```tsx
import { Status } from '@reglyph/chats';

<Status status="dnd" label="In a meeting" />;
```

Use `compact` beside an avatar to hide the text visually. Without a status the component renders nothing.

## API Reference

The ref and native attributes go to the outer `<span>`.

| Prop        | Type                             | Default     | Description                                              |
| ----------- | -------------------------------- | ----------- | -------------------------------------------------------- |
| `status`    | `"online" \| "offline" \| "dnd"` | —           | Current presence supplied by your app.                   |
| `label`     | `string`                         | Status text | Overrides “Online”, “Offline” or “Do not disturb”.       |
| `indicator` | `ReactNode`                      | Status icon | Replaces the decorative icon. Pass `null` for text only. |
| `compact`   | `boolean`                        | `false`     | Keeps the label available to screen readers.             |
