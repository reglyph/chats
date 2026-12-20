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

Filter the items before passing them to [DialogList](../DialogList/README.md). On narrow screens, use `hidden` to preserve the search field while a thread is open. On Back, focus the active card or the search field.

## API Reference

The ref and native attributes go to `<nav>`. The parent sets its width.

| Prop         | Type        | Default   | Description                                  |
| ------------ | ----------- | --------- | -------------------------------------------- |
| `children`   | `ReactNode` | —         | Search, navigation and other inbox controls. |
| `aria-label` | `string`    | `"Inbox"` | Identifies this navigation landmark.         |
| `hidden`     | `boolean`   | `false`   | Hides the sidebar without unmounting it.     |
| `className`  | `string`    | —         | Extra classes for layout and styling.        |
