# MessageList

Renders a conversation with grouped messages, delivery states and scroll restoration.

## Usage

```tsx
import { MessageList } from '@reglyph/chats';

<MessageList
  key={dialogId}
  aria-label="Order history"
  messages={messages}
  hasOlder={hasOlder}
  loadingOlder={loadingOlder}
  onLoadOlder={loadOlder}
/>;
```

Pass a new array in chronological order when data changes. Keep each `id` stable across retries and confirmations. To restore the reading position, save `onAnchorChange` per conversation and pass it back as `initialAnchor` on remount.

### When the reader reaches the end

`onAtEndChange` reports whether the scroll position is within 1 CSS pixel
of the bottom. The last row may already be visible farther up.
Check that the panel is open and the document visible before marking it read.

The list follows new messages within 48 CSS pixels of the bottom. In
that range `onAnchorChange` can report `undefined` even while `atEnd` is
false. A pending new-message shortcut keeps the anchor with
`hasNewMessages: true` until the reader catches up.

## Long conversations

Keep unchanged message objects, label objects and callbacks stable. Replace
only the rows that change, for example the outgoing row that received a
receipt. Treat the message and nested attachments as immutable.
Keep draft state in the composer so typing does not recreate list callbacks.

The default list keeps all loaded messages in the DOM. To bound the number
of rendered messages in a long log, try
`<MessageList virtualize messages={messages} />` inside a panel with a fixed
height. It renders nearby pages, the tail and focused content. A saved
`initialAnchor` keeps its page available. Each page contains up to 32 rows
and starts a new author group. Heights are estimated until a page is seen.
Browsers without IntersectionObserver render all pages after mount.

Unmounted rows cannot be found by browser search, screen readers or DOM
queries. Keep the default for full-history navigation and direct links to
arbitrary rows. Store persistent state for custom row controls in the host.

For thousands of messages, use `virtualize` when the above trade-offs fit
your application. While an async send is pending, only mounted reply buttons
need to change their disabled state. The selected quote survives row unmounts.

## Keyboard navigation

With a focusable [ChatInput](../ChatInput/README.md) in the same ChatContainer,
Tab skips the log and repeated Reply buttons. Links, file controls and
retries remain reachable. A scrollable conversation without a load button
offers a small up arrow on keyboard focus. Activate it to read from the
first message. Override its label with `labels.jumpToStart`.

Activating **Load older messages** moves focus to the log and shows the
start of the new page when it arrives. Scrolling to the top loads history
without moving focus or changing the reading position. New announcements
include the sender name. Reply descriptions include the sender and time.
Use `labels.you` for outgoing messages without an author name.

From the composer, Alt+↑ focuses the latest available Reply button or the log
if there are no replies. Use ↑ and ↓ to move between mounted replies,
Enter to reply and Escape to return to the draft. Forward `buttonProps` in
custom reply buttons. Without a focusable composer the log and Reply
buttons keep their normal tab stops.

## Dates and animation

Choose a clock on [ChatContainer or ChatProvider](../ChatContainer/README.md#time-zone-and-message-display).
Native time tooltips show the date, time with seconds and time zone. To
customize relative headings, supply `labels={{ today: 'Today’s messages', yesterday: 'Previous day' }}`.
Disabling day headings keeps manual `separatorBefore` labels and grouping.

Only newly arrived messages animate. Initial history and older pages appear
immediately. The stylesheet respects `prefers-reduced-motion`. Set
`--rg-message-duration` to change the default 180ms duration.

## Replies and attachments

With an editable [ChatInput](../ChatInput/README.md#usage) in the same
ChatContainer, confirmed messages have a **Reply** action by default. It
focuses the input, shows a preview and includes the row ID as `replyToId`
on send. If the original disappears, cancel the reply or restore the row
before sending. Keep the same author ID, direction and creation time across
refreshes. Equivalent ISO times such as `20:30:00Z` and `21:30:00.000+01:00`
on the same date preserve the selection. A change in the actual instant,
even below millisecond precision, invalidates it.
Set `withReplies={false}` to hide the actions. If the reader has already
selected a built-in reply, disabling replies makes that selection
unavailable. The draft stays blocked until the reader cancels the reply
or you restore the original and allow replies again.

Return `false` from `canReply(message)` to exclude a row. Use
`onBeforeReply(id, event)` to observe a selection or call
`event.preventDefault()` in that handler to cancel it. The existing
`onReply(id)` callback replaces built-in selection. When local and server
IDs differ, resolve the row ID there and pass the server quote to
[ChatInput](../ChatInput/README.md#reply-with-a-file). Passing
`replyTo={undefined}` keeps an empty selection under your control. If
you change your reply policy, clear any disallowed quote in your state.
`onOpenQuote` receives `message.replyTo.id`. Use that ID to locate the
original or fetch it if it is outside the loaded history.

```tsx
<MessageList
  messages={messages}
  onReply={selectMessage}
  onOpenQuote={showOriginal}
  trustedAttachmentOrigins={['https://files.example.org']}
/>
```

Use `text: ''` for files without a caption. Relative paths and blob URLs work by default. Allow external HTTPS origins explicitly.

Pass `attachments` on a row to group multiple files into a single message.
Give every attachment its own ID. Images form a mosaic in selection order.
The preview popup supports arrow keys, Escape and downloads. Other files
appear below the photos with names, sizes and download controls.

```tsx
import { MessageList, type ChatMessage } from '@reglyph/chats';

const messages: ChatMessage[] = [
  {
    id: 'm1',
    type: 'incoming',
    createdAt: '2026-03-04T20:30:00Z',
    text: 'Pickup instructions',
    attachments: [
      {
        id: 'a',
        kind: 'image',
        name: 'map.jpg',
        size: 54000,
        url: '/map.jpg',
      },
      {
        id: 'b',
        kind: 'image',
        name: 'gate.jpg',
        size: 32000,
        url: '/gate.jpg',
      },
      {
        id: 'c',
        kind: 'file',
        name: 'pass.pdf',
        size: 12700,
        url: '/pass.pdf',
      },
    ],
  },
];

<MessageList messages={messages} />;
```

The original `attachment` property still works for a single file. When both
properties are present, `attachments` wins. The list checks every URL before
calling `renderAttachment` once per file. Relative paths and blob URLs
work by default. For absolute HTTPS links, pass the trusted origins even
for your own site. Each entry must match `new URL(url).origin` exactly,
without a trailing slash. Revoke local blob URLs after removal.

## Delivery and retry

Use `failed` for a confirmed rejection. For a lost response, use `unknown` and offer `onCheckHistory`. Only enable `retryable: true` for an unknown result if the server deduplicates the same request key and payload.

## Custom content

Use `renderBody` to replace text while keeping the timestamp, reply and retry controls.

```tsx
import { MessageList, type MessageRenderProps } from '@reglyph/chats';

function renderBody({ message, defaultNode }: MessageRenderProps) {
  const order = orders.get(message.id);
  if (!order) return defaultNode;
  return <OrderCard order={order} />;
}

<MessageList messages={messages} renderBody={renderBody} />;
```

## API Reference

The ref and native attributes go to the scrollable `<div role="log">`. Give each log a unique accessible name.

### History

| Prop            | Type                          | Default                     | Description                                                                                       |
| --------------- | ----------------------------- | --------------------------- | ------------------------------------------------------------------------------------------------- |
| `messages`      | `readonly ChatMessage[]`      | **Required**                | Each row needs `id`, `type`, `text` and an ISO `createdAt` with a time zone.                      |
| `virtualize`    | `boolean`                     | `false`                     | Mount [nearby pages](#long-conversations) in long histories.                                      |
| `withScrollbar` | `boolean`                     | Inherited, otherwise `true` | Show the [overlay scrollbar](../ChatScrollbar/README.md) on hover. Hiding it preserves scrolling. |
| `style`         | `ChatScrollbarProps['style']` | —                           | Native styles and `--rg-*` variables on the log.                                                  |
| `labels`        | `Partial<MessageListLabels>`  | English                     | Overrides actions, delivery and fallback text.                                                    |
| `loading`       | `boolean`                     | `false`                     | Shows the initial loader.                                                                         |
| `error`         | `ReactNode`                   | —                           | Shows an initial load error.                                                                      |
| `onRetryLoad`   | `() => void`                  | —                           | Retries the initial request.                                                                      |
| `hasOlder`      | `boolean`                     | `false`                     | Indicates an earlier page is available.                                                           |
| `loadingOlder`  | `boolean`                     | `false`                     | Shows progress above existing rows.                                                               |
| `olderError`    | `ReactNode`                   | —                           | Pauses automatic loading and shows the error.                                                     |
| `onLoadOlder`   | `() => void`                  | —                           | Requests the previous page on scroll or button activation.                                        |

### Reading position

| Prop             | Type                                           | Default | Description                                                                                                        |
| ---------------- | ---------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------ |
| `initialAnchor`  | `MessageAnchor`                                | End     | Restores a row ID and offset on mount. Set `hasNewMessages` for unread arrivals.                                   |
| `onAnchorChange` | `(anchor: MessageAnchor \| undefined) => void` | —       | Save the anchor by conversation. It clears when following new messages without a pending shortcut.                 |
| `onAtEndChange`  | `(atEnd: boolean) => void`                     | —       | Reports the [bottom scroll position](#when-the-reader-reaches-the-end). Check panel and tab visibility separately. |

### Message actions

| Prop                       | Type                                | Default   | Description                                            |
| -------------------------- | ----------------------------------- | --------- | ------------------------------------------------------ |
| `onRetry`                  | `(id: string) => void`              | —         | Retries an eligible outgoing message by row ID.        |
| `onCheckHistory`           | `(id: string) => void`              | —         | Checks an unknown send without reposting it.           |
| `withReplies`              | `boolean`                           | Automatic | Set to `false` to hide all reply buttons.              |
| `onBeforeReply`            | `MessageListProps['onBeforeReply']` | —         | Observe or cancel before built-in or custom selection. |
| `onReply`                  | `(id: string) => void`              | —         | Replace built-in selection with a row ID handler.      |
| `canReply`                 | `(message: ChatMessage) => boolean` | —         | Further restricts which messages accept replies.       |
| `onOpenQuote`              | `(id: string) => void`              | —         | Opens or fetches the original by its quote ID.         |
| `trustedAttachmentOrigins` | `readonly string[]`                 | `[]`      | Extra HTTPS origins allowed for images and files.      |

### Formatting

| Prop               | Type                               | Default                           | Description                                           |
| ------------------ | ---------------------------------- | --------------------------------- | ----------------------------------------------------- |
| `dateSeparators`   | `DateSeparators`                   | Inherited, otherwise `"relative"` | Use `"relative"`, `"date"` or `false`.                |
| `messageAnimation` | `MessageAnimation`                 | Inherited, otherwise `"fade"`     | Use `"fade"`, `"slide"`, `"scale"` or `false`.        |
| `dayKey`           | `(createdAt: string) => string`    | Calendar day                      | Overrides grouping in the chat's time zone.           |
| `formatDay`        | `(createdAt: string) => ReactNode` | —                                 | Replaces the heading when day separators are enabled. |
| `formatTime`       | `(createdAt: string) => ReactNode` | HH:mm                             | Formats the time shown in a bubble.                   |
| `formatFileSize`   | `(bytes: number) => string`        | Decimal                           | Formats attachment sizes.                             |

### Custom rendering

| Prop                | Type                                                   | Default         | Description                                           |
| ------------------- | ------------------------------------------------------ | --------------- | ----------------------------------------------------- |
| `renderBody`        | `(props: MessageRenderProps) => ReactNode`             | Text            | Replaces only the message content.                    |
| `renderMeta`        | `(props: MessageRenderProps) => ReactNode`             | Time and status | Replaces the metadata.                                |
| `renderMessage`     | `(props: MessageRenderProps) => ReactNode`             | Message         | Replaces the entire bubble, including actions.        |
| `renderAvatar`      | `(props: MessageRenderProps) => ReactNode`             | Avatar          | Renders the group avatar from its first message.      |
| `renderQuote`       | `({ message, quote, defaultNode }) => ReactNode`       | Quote           | Replaces the original message preview.                |
| `renderAttachment`  | `({ message, attachment, defaultNode }) => ReactNode`  | File card       | Renders a file or image.                              |
| `renderReplyButton` | `({ message, buttonProps, defaultNode }) => ReactNode` | Reply icon      | Spread `buttonProps` on a replacement button.         |
| `renderState`       | `({ state, defaultNode }) => ReactNode`                | Built-in UI     | Replaces empty, loading, error or older-page content. |
