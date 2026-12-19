# DialogList

Supply the loaded `DialogSummary` values, selection and an `onSelect(id)`
callback. The list forwards its ref to the `ul` and defaults to the accessible
name “Conversations”. The host owns filtering, requests and read receipts.

```tsx
import { DialogCard, DialogList } from '@reglyph/chats';

<DialogList
  items={matches}
  activeId={activeId}
  onSelect={openConversation}
  loading={loading}
  error={error && 'Could not load conversations'}
  onRetry={reload}
  filtered={Boolean(query.trim())}
  renderCard={({ item, cardProps, defaultNode }) =>
    pinned.has(item.id) ? (
      <DialogCard {...cardProps} badge="Pinned" />
    ) : (
      defaultNode
    )
  }
/>;
```

- Empty `items` show “Loading conversations”, “No conversations” or
  “No matches” according to `loading` and `filtered`. An error can appear
  alongside the last good items. Omit `onRetry` for permanent errors.
- Override `labels` or `renderState` to translate or replace each state.
  `formatTime` and `formatUnread` pass through to the cards.
- Up, Down, Home and End move focus between enabled buttons and links.
  Enter activates a focused card. Space activates a button. Selection stays
  with the host. A canceled `onKeyDown` suppresses internal navigation.
- A custom card should expose one focusable button or link per item,
  preserve `aria-current` and call the supplied `onSelect()`.

See the [interactive stories](./__stories__/DialogList.stories.tsx) for keyboard
selection, filtering and recovery.
