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

## Replies and attachments

`onReply` receives the row ID. Resolve it to the original server ID before setting `replyTo` on [ChatInput](../ChatInput/README.md#reply-with-a-file). `onOpenQuote` receives the server ID directly.

```tsx
<MessageList
  messages={messages}
  onReply={selectMessage}
  onOpenQuote={showOriginal}
  trustedAttachmentOrigins={['https://files.example.org']}
/>
```

Use `text: ''` for files without a caption. Relative paths and blob URLs work by default. Allow external HTTPS origins explicitly.

## Delivery and retry

Use `failed` for a confirmed rejection. For a lost response, use `unknown` and offer `onCheckHistory`. Only enable `retryable: true` for an unknown result if the server deduplicates the same request key and payload.

## Custom content

Use `renderBody` to replace text while keeping the timestamp, reply and retry controls.

```tsx
<MessageList
  messages={messages}
  renderBody={({ message, defaultNode }) =>
    orders.has(message.id) ? (
      <OrderCard order={orders.get(message.id)} />
    ) : (
      defaultNode
    )
  }
/>
```

## API Reference

The ref and native attributes go to the scrollable `<div role="log">`. Give each log a unique accessible name.

### History

| Prop           | Type                         | Default      | Description                                                                  |
| -------------- | ---------------------------- | ------------ | ---------------------------------------------------------------------------- |
| `messages`     | `readonly ChatMessage[]`     | **Required** | Each row needs `id`, `type`, `text` and an ISO `createdAt` with a time zone. |
| `labels`       | `Partial<MessageListLabels>` | English      | Overrides actions, delivery and fallback text.                               |
| `loading`      | `boolean`                    | `false`      | Shows the initial loader.                                                    |
| `error`        | `ReactNode`                  | —            | Shows an initial load error.                                                 |
| `onRetryLoad`  | `() => void`                 | —            | Retries the initial request.                                                 |
| `hasOlder`     | `boolean`                    | `false`      | Indicates an earlier page is available.                                      |
| `loadingOlder` | `boolean`                    | `false`      | Shows progress above existing rows.                                          |
| `olderError`   | `ReactNode`                  | —            | Pauses automatic loading and shows the error.                                |
| `onLoadOlder`  | `() => void`                 | —            | Requests the previous page on scroll or button activation.                   |

### Reading position

| Prop             | Type                                           | Default | Description                                                                                       |
| ---------------- | ---------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------- |
| `initialAnchor`  | `MessageAnchor`                                | End     | Restores a row ID and offset on mount. Set `hasNewMessages` for unread arrivals.                  |
| `onAnchorChange` | `(anchor: MessageAnchor \| undefined) => void` | —       | Save the anchor by conversation. At the end it clears.                                            |
| `onAtEndChange`  | `(atEnd: boolean) => void`                     | —       | Reports whether the latest row is visible. Check panel and tab visibility before marking it read. |

### Message actions

| Prop                       | Type                                | Default | Description                                       |
| -------------------------- | ----------------------------------- | ------- | ------------------------------------------------- |
| `onRetry`                  | `(id: string) => void`              | —       | Retries an eligible outgoing message by row ID.   |
| `onCheckHistory`           | `(id: string) => void`              | —       | Checks an unknown send without reposting it.      |
| `onReply`                  | `(id: string) => void`              | —       | Enables replies to available, confirmed messages. |
| `canReply`                 | `(message: ChatMessage) => boolean` | —       | Further restricts which messages accept replies.  |
| `onOpenQuote`              | `(id: string) => void`              | —       | Opens or fetches the original by server ID.       |
| `trustedAttachmentOrigins` | `readonly string[]`                 | `[]`    | Extra HTTPS origins allowed for images and files. |

### Formatting

| Prop             | Type                               | Default  | Description                                         |
| ---------------- | ---------------------------------- | -------- | --------------------------------------------------- |
| `dayKey`         | `(createdAt: string) => string`    | ISO date | Groups rows by calendar day in the supplied offset. |
| `formatDay`      | `(createdAt: string) => ReactNode` | —        | Adds a heading before each day.                     |
| `formatTime`     | `(createdAt: string) => ReactNode` | HH:mm    | Formats the time shown in a bubble.                 |
| `formatFileSize` | `(bytes: number) => string`        | Decimal  | Formats attachment sizes.                           |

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
