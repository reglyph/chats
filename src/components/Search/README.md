# Search

A controlled search field with a clear button and Escape shortcut.

## Usage

```tsx
import { useState } from 'react';
import { Search } from '@reglyph/chats';

export function CustomerSearch() {
  const [query, setQuery] = useState('');
  return (
    <Search
      value={query}
      onValueChange={setQuery}
      placeholder="Find a customer"
    />
  );
}
```

Use the query to filter your own data. Clear and Escape return an empty string and keep focus in the field.

Inside a [ChatSidebar](../ChatSidebar/README.md#keyboard-navigation), use
↑ and ↓ to browse results or Enter to open the first match. Provide a
localized `aria-description` to describe these shortcuts to screen readers.

## API Reference

The ref and native input attributes go to `<input type="search">`. A disabled or read-only field hides the clear button.

| Prop            | Type                      | Default                  | Description                                                   |
| --------------- | ------------------------- | ------------------------ | ------------------------------------------------------------- |
| `value`         | `string`                  | **Required**             | Current query.                                                |
| `onValueChange` | `(value: string) => void` | **Required**             | Receives edits and clears.                                    |
| `placeholder`   | `string`                  | `"Search"`               | Empty field hint. Defaults to your label if set.              |
| `aria-label`    | `string`                  | `"Search conversations"` | Accessible name when no placeholder or external label is set. |
| `error`         | `string`                  | —                        | Shows an alert and marks the field invalid.                   |
| `clearLabel`    | `string`                  | `"Clear search"`         | Accessible name of the clear button.                          |
| `icon`          | `ReactNode`               | Magnifier                | Leading icon. Pass `null` to hide it.                         |
| `clearIcon`     | `ReactNode`               | Cross                    | Content of the clear button.                                  |
