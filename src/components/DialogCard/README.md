# DialogCard

A conversation preview is a native button with `type="button"`. Its ref
points to that button. The required `item` has an ID, title and unread count.
Optional fields supply an avatar URL, presence, preview and ISO update time.

```tsx
import { DialogCard } from '@reglyph/chats';

<DialogCard
  item={{ id: 'a', title: 'Alex', preview: 'Pickup at six', unreadCount: 2 }}
  active={activeId === 'a'}
  onSelect={select}
  formatUnread={(count) => `Unread replies (${count})`}
/>;
```

`active` sets `aria-current`. A positive count gets an accessible name.
The default time uses the supplied timestamp’s HH:mm. Pass `formatTime`
for local time. `error` replaces the preview. Override `avatar`, `status`
or `badge` with noninteractive content. Use `onClick` and `preventDefault()`
to cancel selection. For a link, replace the whole card through
[DialogList](../DialogList/README.md).
