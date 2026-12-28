# DialogList

Lists selectable conversations and handles loading, empty, filtered and error states.

## Usage

```tsx
import { DialogList } from '@reglyph/chats';

const filtered = query.trim().length > 0;

<DialogList
  items={matches}
  activeId={activeId}
  onSelect={openConversation}
  filtered={filtered}
/>;
```

Pass the filtered items yourself. ↑, ↓, Home and End move focus. Enter activates the focused card.

Inside a [ChatSidebar](../ChatSidebar/README.md#keyboard-navigation) with
an enabled Search, Tab skips the rows. For custom cards, spread `cardProps`
on DialogCard or forward `cardProps.tabIndex` to your button or link.
With the default styles the searchable sidebar scrolls as one region
with search pinned above the results. Attach scroll listeners to ChatSidebar
in that layout. Standalone lists scroll on the `ul`.

## Custom cards

Keep the supplied selection handler and active state when adding a badge.

```tsx
import {
  DialogCard,
  DialogList,
  type DialogCardRenderProps,
} from '@reglyph/chats';

function renderCard({ cardProps, item, defaultNode }: DialogCardRenderProps) {
  if (!pinned.has(item.id)) return defaultNode;
  return <DialogCard {...cardProps} badge="Pinned" />;
}

<DialogList
  items={items}
  activeId={activeId}
  onSelect={select}
  renderCard={renderCard}
/>;
```

## API Reference

The ref and native attributes go to `<ul>`. Each [DialogSummary](../DialogCard/README.md#dialogsummary) needs an ID, title and unread count.

| Prop            | Type                                          | Default                     | Description                                                        |
| --------------- | --------------------------------------------- | --------------------------- | ------------------------------------------------------------------ |
| `items`         | `readonly DialogSummary[]`                    | **Required**                | Visible conversations in display order.                            |
| `withScrollbar` | `boolean`                                     | Inherited, otherwise `true` | Show the [overlay scrollbar](../ChatScrollbar/README.md) on hover. |
| `style`         | `ChatScrollbarProps['style']`                 | —                           | Native styles and `--rg-*` variables on the list.                  |
| `activeId`      | `string`                                      | —                           | ID of the selected conversation.                                   |
| `onSelect`      | `(id: string) => void`                        | **Required**                | Receives the conversation ID.                                      |
| `filtered`      | `boolean`                                     | `false`                     | Switches empty text to “No matches”.                               |
| `loading`       | `boolean`                                     | `false`                     | Shows a loader when the list is empty.                             |
| `error`         | `ReactNode`                                   | —                           | Shows an alert alongside any existing cards.                       |
| `onRetry`       | `() => void`                                  | —                           | Adds a retry button to the error.                                  |
| `labels`        | `Partial<DialogListLabels>`                   | English                     | Overrides the state and retry text.                                |
| `formatTime`    | `(iso: string) => ReactNode`                  | HH:mm                       | Formats each card’s timestamp.                                     |
| `formatUnread`  | `(count: number) => string`                   | English label               | Names each unread count.                                           |
| `renderCard`    | `(props: DialogCardRenderProps) => ReactNode` | DialogCard                  | Replaces a card. Keep one focusable button or link per item.       |
| `renderState`   | `({ state, defaultNode }) => ReactNode`       | Built-in UI                 | Replaces the loading, empty, no-match or error content.            |
| `aria-label`    | `string`                                      | `"Conversations"`           | Accessible name of the list.                                       |
