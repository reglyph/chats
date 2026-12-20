# Loader

Shows a loading status while the conversation or an earlier page loads.

## Usage

```tsx
import { Loader } from '@reglyph/chats';

<Loader compact label="Loading earlier messages" />;
```

Use the full loader for the first page and `compact` above a list that already has messages.

## API Reference

The ref and native attributes go to `<div role="status">`.

| Prop       | Type        | Default     | Description                                           |
| ---------- | ----------- | ----------- | ----------------------------------------------------- |
| `label`    | `string`    | `"Loading"` | Visible status or accessible name for custom content. |
| `compact`  | `boolean`   | `false`     | Removes the placeholder bubbles and reduces padding.  |
| `children` | `ReactNode` | —           | Replaces the default text and placeholders.           |
