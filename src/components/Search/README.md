# Search

The host controls `value` and filters its own data. The ref, class name,
style and native input attributes apply to the search field.

```tsx
import { Search } from '@reglyph/chats';

<Search
  aria-label="Find a customer"
  placeholder="Customer name"
  value={query}
  onValueChange={setQuery}
  clearLabel="Clear customer name"
/>;
```

The default accessible name is “Search conversations” when no label or
placeholder is supplied. Clear returns focus to the field. Escape clears a
nonempty editable query and leaves an IME composition alone. A canceled
`onChange` or `onKeyDown` suppresses the built-in action. `readOnly` and
`disabled` hide Clear. `error` adds an alert and preserves existing input
descriptions. Replace the decorative `icon` or `clearIcon` with a React node.
