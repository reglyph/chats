# ChatInput

A controlled message composer with replies, a single attachment and a send button.

## Usage

```tsx
import { useState } from 'react';
import { ChatInput, type SendPayload } from '@reglyph/chats';

export function Composer({ send }: { send: (draft: SendPayload) => boolean }) {
  const [text, setText] = useState('');
  return (
    <ChatInput
      value={text}
      onValueChange={setText}
      onSend={(draft) => {
        if (send(draft)) setText('');
      }}
    />
  );
}
```

Enter sends. Shift+Enter adds a line. Clear the draft only after your app accepts it.

## Reply with a file

Pass a quote with the original server ID. Enable file selection with both `filePolicy` and `onFileSelect`.

```tsx
<ChatInput
  value={text}
  onValueChange={setText}
  replyTo={quote}
  onClearReply={() => setQuote(undefined)}
  filePolicy={{ accept: ['image/png'], maxBytes: 2 * 1024 * 1024 }}
  onFileSelect={upload}
  attachment={attachment}
  onRemoveAttachment={removeFile}
  onSend={send}
/>
```

Validate and upload the file in your app. Set `attachment` to `{ state: 'ready', file }` to allow sending without a caption. See the [custom uploader](../../../scripts/package/consumer.tsx).

## Replace the send button

Spread `buttonProps` to keep focus, keyboard controls and the disabled state.

```tsx
<ChatInput
  value={text}
  onValueChange={setText}
  onSend={send}
  renderSendButton={({ buttonProps }) => <button {...buttonProps}>Send</button>}
/>
```

## API Reference

The ref and native attributes go to `<textarea>`. Set `disabled` or `readOnly` to lock all actions.

### Composer

| Prop            | Type                             | Default             | Description                                                  |
| --------------- | -------------------------------- | ------------------- | ------------------------------------------------------------ |
| `value`         | `string`                         | **Required**        | Current draft text.                                          |
| `onValueChange` | `(value: string) => void`        | **Required**        | Receives the edited draft.                                   |
| `onSend`        | `(payload: SendPayload) => void` | **Required**        | Receives `text` and optional `attachmentId` and `replyToId`. |
| `error`         | `string`                         | —                   | Shows an alert and marks the field invalid.                  |
| `sendLabel`     | `string`                         | `"Send"`            | Accessible name of the send button.                          |
| `labels`        | `Partial<ChatInputLabels>`       | English             | Overrides reply, file and status text.                       |
| `placeholder`   | `string`                         | `"Type a message…"` | Empty field hint.                                            |
| `aria-label`    | `string`                         | `"Message"`         | Accessible name of the editor.                               |

### Replies

| Prop           | Type         | Default | Description                                                                                 |
| -------------- | ------------ | ------- | ------------------------------------------------------------------------------------------- |
| `replyTo`      | `Quote`      | —       | Original ID, `state: 'available'`, author and excerpt. An unavailable quote blocks sending. |
| `onClearReply` | `() => void` | —       | Removes the quote from the draft.                                                           |

### Files

| Prop                       | Type                        | Default | Description                                                              |
| -------------------------- | --------------------------- | ------- | ------------------------------------------------------------------------ |
| `filePolicy`               | `FilePolicy`                | —       | Allowed types in `accept` and a positive `maxBytes` limit.               |
| `onFileSelect`             | `(file: File) => void`      | —       | Receives a selected or replacement file.                                 |
| `attachment`               | `DraftAttachment`           | —       | One `uploading`, `failed` or `ready` file. Only ready files can be sent. |
| `onRetryUpload`            | `() => void`                | —       | Retries a failed upload unless `retryable` is false.                     |
| `onRemoveAttachment`       | `() => void`                | —       | Cancel the upload and clear the selection.                               |
| `trustedAttachmentOrigins` | `readonly string[]`         | `[]`    | Extra HTTPS origins allowed for previews.                                |
| `formatFileSize`           | `(bytes: number) => string` | Decimal | Formats the size of a ready file.                                        |

### Custom rendering

| Prop                 | Type                                               | Default      | Description                                                    |
| -------------------- | -------------------------------------------------- | ------------ | -------------------------------------------------------------- |
| `renderSendButton`   | `(props: SendButtonRenderProps) => ReactNode`      | Send icon    | Replaces the send button.                                      |
| `renderAttachButton` | `(props: ChatInputButtonRenderProps) => ReactNode` | Paperclip    | Replaces the file picker button.                               |
| `renderReply`        | `({ replyTo, defaultNode }) => ReactNode`          | Quote        | Replaces the quote preview.                                    |
| `renderAttachment`   | `({ attachment, defaultNode }) => ReactNode`       | File preview | Replaces the preview while keeping retry and removal controls. |
