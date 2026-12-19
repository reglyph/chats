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

`renderBody` replaces the text inside the bubble. `renderMeta` receives the time and any delivery label. `renderMessage` replaces the complete message inside a stable keyed row. A custom row owns its semantics, actions and accessible status.

## Replies and attachments

Pass `onReply` to show a Reply button on incoming and confirmed outgoing
messages. Supply `canReply` for additional permission checks. Mark outgoing
messages awaiting confirmation as `sending` or `unknown`. System, failed,
unconfirmed and unavailable messages have no Reply button.
Use `renderReplyButton` to wrap `defaultNode` or spread `buttonProps`
onto your own button to keep the action and accessible label.

```tsx
<MessageList
  aria-label="Order history"
  messages={messages}
  onReply={(rowKey) => selectOriginal(serverIdByKey.get(rowKey))}
  onOpenQuote={(serverId) => revealOriginal(serverId)}
  trustedAttachmentOrigins={['https://files.example.org']}
  renderQuote={({ defaultNode }) => <aside>{defaultNode}</aside>}
  renderAttachment={({ attachment, defaultNode }) =>
    attachment.kind === 'image' && attachment.url ? (
      <PhotoViewer file={attachment} />
    ) : (
      defaultNode
    )
  }
/>
```

`onReply` receives the stable row key. Resolve it to a server ID before
sending the reply. A `replyTo` preview contains the original server ID,
`state: 'available'`, author and excerpt. Selecting it calls `onOpenQuote`
with that server ID. The host can load older rows, look up the matching
row key and focus its `[data-message-id]` element within the list ref.
Omit `onOpenQuote` for a static quote.

When access changes, remove stale content from the host state. Pass
`replyTo: { id, state: 'unavailable' }` on affected replies and
`unavailable: true` on the original. The list hides the original body,
author, quote and attachment before invoking custom row renderers.

Supply one `attachment` with its ID, kind (`image` or `file`), name,
byte size and optional URL and image alt text. Use `text: ''` for a
file without a caption. The host authorizes access, creates and revokes
local blob URLs and clears denied URLs. Relative paths and blob URLs
are accepted by default. Allow additional HTTPS origins with
`trustedAttachmentOrigins`. Missing or blocked URLs leave a file card
without a link. If the preview fails, users can still open a permitted
file. Custom renderers receive the same filtered URLs as the default card.

Use `formatFileSize` to replace the decimal size formatter and `labels`
for action or fallback text. See the [interactive stories](./__stories__/MessageList.stories.tsx)
for previews, long filenames and unavailable content.

## History and delivery

Pass a new array when messages change. Keep the same `id` when a send is
confirmed. Use a separate `key` on the list when switching conversations.
Keep the array, formatters and render callbacks stable across unrelated draft
edits so React can skip rendering unchanged history. Replace them when their
data changes. Look up custom fields by row ID in the host.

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
`seen`, `failed` and `unknown`. A confirmed rejection uses `failed` and offers
`onRetry` by default. Set `retryable: false` for permanent failures. Use
`unknown` after a lost response and provide `onCheckHistory` for a read-only
check. For `unknown`, retry requires explicit `retryable: true` and `onRetry`.
Enable it only if the backend deduplicates the same request key and payload.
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

Store `onAnchorChange` values by conversation and pass them back through
`initialAnchor` on remount. A cleared anchor follows the end. When an
incoming event arrives while the list is unmounted, set `hasNewMessages: true`
on its saved anchor to restore the shortcut without losing the reading position.
