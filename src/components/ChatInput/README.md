# ChatInput

A controlled message composer with replies, optional file attachments and a send button.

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

## Pick several files

Set `withAttachments` to enable the paperclip, file drops and clipboard images.
The built-in picker keeps the selection in memory and passes the original
`File[]` in `onSend`. An empty selection produces the usual text payload.

```tsx
<ChatInput
  withAttachments
  value={text}
  onValueChange={setText}
  onSend={({ text, files = [] }) => {
    if (!enqueue(text, files)) return false;
    setText('');
  }}
/>
```

By default the built-in picker accepts up to 10 nonempty files of up to
10 MiB each. Override `filePolicy` for your service. Return `false` synchronously
to keep a rejected selection. Use the controlled props below for asynchronous
uploads. Remount the composer with `key={dialogId}` when switching conversations.

For a local message, import `createLocalAttachment` from `@reglyph/chats`
and set `attachments: files.map(createLocalAttachment)`. Your app owns the
resulting blob URLs. Call `URL.revokeObjectURL(file.url)` when the message
is discarded. See the [local example](../../../examples/playground/Demo.tsx).

## Upload before sending

With `onFilesSelect`, append one `DraftAttachment` per selected file. Keep the
order stable as uploads finish. The send action waits until every file is
ready, then passes `attachmentIds` in that order. Pass the uploaded descriptors
to [MessageList](../MessageList/README.md#replies-and-attachments) as `attachments`.

```tsx
<ChatInput
  withAttachments
  value={text}
  onValueChange={setText}
  filePolicy={policy}
  attachments={uploads}
  onFilesSelect={startUploads}
  onRetryUpload={(index) => retry(index)}
  onRemoveAttachment={(index) => cancel(index)}
  onSend={send}
/>
```

## Reply with a file

Pass a quote with the original server ID. The single-file API still supports replacement through `onFileSelect` and sends `attachmentId`.

```tsx
<ChatInput
  value={text}
  onValueChange={setText}
  replyTo={quote}
  onClearReply={() => setQuote(undefined)}
  withAttachments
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

| Prop            | Type                             | Default             | Description                                                                                                  |
| --------------- | -------------------------------- | ------------------- | ------------------------------------------------------------------------------------------------------------ |
| `value`         | `string`                         | **Required**        | Current draft text.                                                                                          |
| `onValueChange` | `(value: string) => void`        | **Required**        | Receives the edited draft.                                                                                   |
| `onSend`        | `(payload: SendPayload) => void` | **Required**        | Receives `text`, optional `replyToId` and either `files`, `attachmentIds` or `attachmentId` for attachments. |
| `error`         | `string`                         | —                   | Shows an alert and marks the field invalid.                                                                  |
| `sendLabel`     | `string`                         | `"Send"`            | Accessible name of the send button.                                                                          |
| `labels`        | `Partial<ChatInputLabels>`       | English             | Overrides reply, file and status text.                                                                       |
| `placeholder`   | `string`                         | `"Type a message…"` | Empty field hint.                                                                                            |
| `aria-label`    | `string`                         | `"Message"`         | Accessible name of the editor.                                                                               |

### Replies

| Prop           | Type         | Default | Description                                                                                 |
| -------------- | ------------ | ------- | ------------------------------------------------------------------------------------------- |
| `replyTo`      | `Quote`      | —       | Original ID, `state: 'available'`, author and excerpt. An unavailable quote blocks sending. |
| `onClearReply` | `() => void` | —       | Removes the quote from the draft.                                                           |

### Files

| Prop                       | Type                         | Default                                                 | Description                                                                                 |
| -------------------------- | ---------------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `withAttachments`          | `boolean`                    | Off unless using the controlled API                     | Enable local attachments. Explicit `false` also disables controlled previews and selection. |
| `filePolicy`               | `FilePolicy`                 | All types, 10 MiB each, 10 files with `withAttachments` | Set `accept`, `maxBytes` per file and optional `maxFiles` per message.                      |
| `onFilesSelect`            | `(files: File[]) => void`    | —                                                       | Receives each new batch for controlled uploads.                                             |
| `attachments`              | `readonly DraftAttachment[]` | —                                                       | Controlled selections. Takes precedence over `attachment`.                                  |
| `onFileSelect`             | `(file: File) => void`       | —                                                       | Receives a selected or replacement file.                                                    |
| `attachment`               | `DraftAttachment`            | —                                                       | One `uploading`, `failed` or `ready` file. Only ready files can be sent.                    |
| `onRetryUpload`            | `(index: number) => void`    | —                                                       | Retries a failed selection by index unless `retryable` is false.                            |
| `onRemoveAttachment`       | `(index: number) => void`    | —                                                       | Cancel and remove the selected upload.                                                      |
| `trustedAttachmentOrigins` | `readonly string[]`          | `[]`                                                    | Extra HTTPS origins allowed for previews.                                                   |
| `formatFileSize`           | `(bytes: number) => string`  | Decimal                                                 | Formats the size of a ready file.                                                           |

### Custom rendering

| Prop                 | Type                                               | Default      | Description                                                    |
| -------------------- | -------------------------------------------------- | ------------ | -------------------------------------------------------------- |
| `renderSendButton`   | `(props: SendButtonRenderProps) => ReactNode`      | Send icon    | Replaces the send button.                                      |
| `renderAttachButton` | `(props: ChatInputButtonRenderProps) => ReactNode` | Paperclip    | Replaces the file picker button.                               |
| `renderReply`        | `({ replyTo, defaultNode }) => ReactNode`          | Quote        | Replaces the quote preview.                                    |
| `renderAttachment`   | `({ attachment, defaultNode }) => ReactNode`       | File preview | Replaces the preview while keeping retry and removal controls. |
