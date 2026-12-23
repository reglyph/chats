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
        if (!send(draft)) return false;
        setText('');
      }}
    />
  );
}
```

Enter sends. Shift+Enter adds a line. Clear the draft only after your app accepts it.

Set `autoFocus` to start typing as soon as the conversation opens. The
caret appears without scrolling the page or highlighting the field.
If you keep conversations mounted, pass `autoFocus={isOpen && activeId === id}`
so only the newly opened conversation takes focus. Tab navigation still
shows the keyboard indicator.

With a [MessageList](../MessageList/README.md#keyboard-navigation) in the same
ChatContainer, Alt+↑ moves to the last available reply button or to the
history if there are no replies. Escape returns to the composer.

Return `true` or nothing from `onSend` to accept a draft and clear the built-in
selection. Return `false` to keep it. The composer also accepts a Promise of
either result. While it waits, text is read-only and another send is disabled.
A rejected Promise keeps the files and shows `labels.sendFailed`. The app
still owns the text, quote and controlled uploads. Use `key={dialogId}` when
switching conversations. If your callback returns an unrelated value, wrap
it in a block and explicitly return the acceptance decision.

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
10 MiB each. A custom `filePolicy` replaces those defaults. Omitting `maxFiles`
in a custom policy removes the batch count limit. A drop on the surrounding
panel goes to the only visible, enabled composer with a picker. If several
qualify, drop on the intended composer directly.

| Selection mode                    | Validation                                                                                                                   | Sent with the draft            |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| `withAttachments` alone           | The composer checks count, nonzero size, type and maximum bytes. Select a failed file's name in the alert to reach its card. | Original `files`               |
| `onFilesSelect` and `attachments` | The composer limits the total count. Your app validates each file, handles upload and reports failures.                      | Ready `attachmentIds` in order |
| `onFileSelect` and `attachment`   | One replacement file at a time. Pasting or dropping several shows an error. Your app validates the file and uploads it.      | Ready `attachmentId`           |

For either controlled picker, pass `withAttachments` or an explicit policy.
Check the file again on your server before accepting an upload.

For a local message, import `createLocalAttachment` from `@reglyph/chats`
and set `attachments: files.map(createLocalAttachment)`. Your app owns the
resulting blob URLs. Call `URL.revokeObjectURL(file.url)` when the message
is discarded. See the [local example](../../../website/playground/src/components/Demo/Demo.tsx).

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

| Prop            | Type                       | Default             | Description                                                            |
| --------------- | -------------------------- | ------------------- | ---------------------------------------------------------------------- |
| `value`         | `string`                   | **Required**        | Current draft text.                                                    |
| `onValueChange` | `(value: string) => void`  | **Required**        | Receives the edited draft.                                             |
| `onSend`        | `ChatInputProps['onSend']` | **Required**        | Receives `SendPayload`. Return a boolean, void or a Promise of either. |
| `autoFocus`     | `boolean`                  | `false`             | Focuses the editable field on mount or when set to `true`.             |
| `error`         | `string`                   | —                   | Shows an alert and marks the field invalid.                            |
| `sendLabel`     | `string`                   | `"Send"`            | Accessible name of the send button.                                    |
| `labels`        | `Partial<ChatInputLabels>` | English             | Overrides reply, file and status text.                                 |
| `placeholder`   | `string`                   | `"Type a message…"` | Empty field hint.                                                      |
| `aria-label`    | `string`                   | `"Message"`         | Accessible name of the editor.                                         |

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
