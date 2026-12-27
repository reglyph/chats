# DialogCard

A conversation button with a last-message preview, presence and unread count.

## Usage

```tsx
import { DialogCard, type DialogSummary } from '@reglyph/chats';

const item: DialogSummary = {
  id: 'a',
  title: 'Alex',
  preview: 'Pickup at six',
  unreadCount: 2,
};

<DialogCard item={item} active={activeId === item.id} onSelect={select} />;
```

Keep the contents non-interactive. To use a link instead of a button, provide `renderCard` on [DialogList](../DialogList/README.md).

## API Reference

The ref and native attributes go to `<button type="button">`. Call `preventDefault()` in `onClick` to cancel selection.

| Prop           | Type                         | Default       | Description                                                                          |
| -------------- | ---------------------------- | ------------- | ------------------------------------------------------------------------------------ |
| `item`         | `DialogSummary`              | **Required**  | Conversation data shown on the card.                                                 |
| `active`       | `boolean`                    | `false`       | Highlights the card and sets `aria-current`.                                         |
| `onSelect`     | `(id: string) => void`       | —             | Receives the selected conversation ID.                                               |
| `avatar`       | `ReactNode`                  | Avatar        | Replaces the photo or initials.                                                      |
| `status`       | `ReactNode`                  | Item status   | Replaces the presence indicator.                                                     |
| `badge`        | `ReactNode`                  | —             | Extra label next to the title.                                                       |
| `receipt`      | `ReactNode`                  | —             | Delivery indicator after the preview. Errors and unread counts take priority.        |
| `error`        | `ReactNode`                  | —             | Replaces the last-message preview.                                                   |
| `formatTime`   | `(iso: string) => ReactNode` | HH:mm         | Overrides the visible update time. The tooltip keeps the chat's date, time and zone. |
| `formatUnread` | `(count: number) => string`  | English label | Names the unread count for screen readers.                                           |

### DialogSummary

| Prop          | Type                             | Default      | Description                              |
| ------------- | -------------------------------- | ------------ | ---------------------------------------- |
| `id`          | `string`                         | **Required** | Stable conversation key.                 |
| `title`       | `string`                         | **Required** | Visible conversation name.               |
| `unreadCount` | `number`                         | **Required** | A positive value shows the unread count. |
| `preview`     | `string`                         | —            | Last message or a file description.      |
| `updatedAt`   | `string`                         | —            | ISO timestamp with a time zone.          |
| `avatarUrl`   | `string`                         | —            | Photo URL.                               |
| `status`      | `"online" \| "offline" \| "dnd"` | —            | Current presence.                        |
