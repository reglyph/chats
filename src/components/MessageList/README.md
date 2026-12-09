# MessageList

Provide messages in chronological order with stable IDs and ISO timestamps. The default time is HH:mm in the supplied offset. Use `formatTime` to apply the host's locale and time zone. System rows omit the clock.

```tsx
import { MessageList } from '@reglyph/chats';

<MessageList
  aria-label="Order history"
  messages={messages}
  renderBody={({ message, defaultNode }) =>
    orders.has(message.id) ? (
      <OrderCard order={orders.get(message.id)} />
    ) : (
      defaultNode
    )
  }
  renderMeta={({ message, defaultNode }) => (
    <>
      {defaultNode}
      {statusById.get(message.id)}
    </>
  )}
/>;
```

`renderBody` replaces content inside the bubble. `renderMeta` receives the time and any delivery label. `renderMessage` replaces the complete message inside a stable keyed row. A custom row owns its semantics, actions and accessible status.

## History and delivery

Pass a new array when messages change. Keep the same `id` when a send is
confirmed. Use a separate `key` on the list when switching conversations.

```tsx
<MessageList
  key={dialogId}
  messages={messages}
  loading={loading}
  error={error}
  onRetryLoad={reload}
  hasOlder={hasOlder}
  loadingOlder={loadingOlder}
  olderError={olderError}
  onLoadOlder={loadOlder}
  onRetry={retryByRowKey}
  onCheckHistory={checkHistory}
  onAtEndChange={setAtEnd}
  labels={{ empty: 'Start a conversation', jump: 'Latest messages' }}
/>
```

Scrolling to the top or activating the history button calls `onLoadOlder`.
Pass an explanation in `olderError` to stop automatic loading and allow a
manual retry. Omit the callback for permanent errors. Use `renderState`
to customize loading, empty, error and older-page content.

Outgoing rows accept `delivery` values of `sending`, `sent`, `delivered`,
`seen`, `failed` and `unknown`. Only failed rows with a handler offer
retry. Set `retryable: false` for permanent failures. An unknown outcome
offers a read-only history check when `onCheckHistory` is available.
The host owns the original request, retry key and read receipts. See the
[working example](../../../examples/playground/HttpDemo.tsx).

## Layout and accessibility

Adjacent messages with the same author, direction and calendar day share
one avatar. Replace or hide it with `renderAvatar`. System messages and
`separatorBefore` start new groups. By default the calendar day is the
date in the timestamp's own offset. Supply `dayKey`, `formatDay` and
`formatTime` together for a different time zone. Day headings are opt-in.
Unsized images and videos reserve `--rg-media-width` (240px) and
`--rg-media-ratio` (4 / 3). Set explicit dimensions for custom media.

The ref points to the keyboard-scrollable log. Give each log a unique
accessible name. New incoming text is announced separately so older pages
and receipt changes stay quiet. The viewport follows arrivals within 48 CSS
pixels of the bottom. Farther up, a shortcut returns to the latest row.
Prepending history preserves the first visible row and its offset. Sending
scrolls to the bottom. Use `onAtEndChange` together with tab and panel
visibility before marking messages read.
