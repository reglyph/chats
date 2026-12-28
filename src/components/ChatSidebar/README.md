# ChatSidebar

Groups search and conversation navigation in an inbox sidebar.

## Usage

```tsx
import { ChatSidebar, DialogList, Search } from '@reglyph/chats';

<ChatSidebar aria-label="Order conversations">
  <Search value={query} onValueChange={setQuery} />
  <DialogList
    items={matches}
    activeId={activeId}
    onSelect={select}
    filtered={!!query}
  />
</ChatSidebar>;
```

Filter the items before passing them to [DialogList](../DialogList/README.md).
On narrow screens, use `hidden` to preserve the query while a thread is open.
Showing the sidebar again leaves focus alone. To focus the message field
when opening a conversation, use [ChatInput](../ChatInput/README.md) with `autoFocus`.

## Keyboard navigation

Place one [Search](../Search/README.md) before the list. Tab reaches the
search field and skips the individual results. From search, ↓ moves to the
first available result, ↑ to the last and Enter opens the first. Moving
focus preserves the current conversation until you activate a result.
Escape returns from a card to search. Press Escape again to clear the query.
To keep the cards in the tab order when search is unavailable, unmount
`Search` or pass `disabled`, `hidden` or `tabIndex={-1}` directly to it.
Hiding just the field with CSS or a hidden ancestor, or disabling a parent
`fieldset`, can leave the cards skipped even though the field is unreachable.

## API Reference

The ref and native attributes go to `<nav>`. The parent sets its width.

| Prop         | Type        | Default   | Description                                  |
| ------------ | ----------- | --------- | -------------------------------------------- |
| `children`   | `ReactNode` | —         | Search, navigation and other inbox controls. |
| `aria-label` | `string`    | `"Inbox"` | Identifies this navigation landmark.         |
| `hidden`     | `boolean`   | `false`   | Hides the sidebar without unmounting it.     |
| `className`  | `string`    | —         | Extra classes for layout and styling.        |
