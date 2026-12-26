# ChatInput

A message composer with an optional controlled draft, replies and file attachments.

## Usage

```tsx
import { ChatInput, type ChatInputProps } from '@reglyph/chats';

export function Composer({ send }: { send: ChatInputProps['onSend'] }) {
  return <ChatInput onSend={send} />;
}
```

Enter sends. Shift+Enter adds a line. Use `defaultValue="Hello!"` for initial
text. Without `value`, the composer manages the draft, including clearing
it after acceptance. A form reset restores the default text and clears local
files and the built-in reply. Canceling the reset leaves the draft intact.
Edits made just after `form.reset()` belong to the next draft. To save
drafts yourself, pass `value` and `onValueChange` and clear the controlled
text after acceptance.

Set `autoFocus` to start typing as soon as the conversation opens. The
caret appears without scrolling the page or highlighting the field.
If you keep conversations mounted, pass `autoFocus={isOpen && activeId === id}`
so only the newly opened conversation takes focus. Tab navigation still
shows the keyboard indicator.

With a [MessageList](../MessageList/README.md#keyboard-navigation) in the same
ChatContainer, Alt+↑ moves to the last available reply button or to the
history if there are no replies. Escape returns to the composer. Tab into a
wide, empty composer to see the shortcut beside the default placeholder.
Pointer focus and automatic focus leave it hidden.

Return the request Promise from `onSend` to keep the draft read-only while
sending. A synchronous `false` or a Promise resolving to `false` keeps the draft.
A thrown error, rejected Promise or a native fetch `Response` with `ok: false`
also shows `labels.sendFailed`. Check `response.ok` before parsing JSON.
An ordinary object such as `{ ok: false }` is an application receipt. Return
`false` or throw to signal failure. Returning nothing, `true` or a Promise
resolving to a saved row clears local text, files and reply. Your application
still owns controlled values.

In the same ChatContainer, selecting a message in MessageList adds
`replyToId` to the next payload. The server assigns the new ID and timestamp.
Passing `replyTo`, including `replyTo={undefined}`, switches the selection
to external control. Use `conversationId` on ChatContainer when switching chats.

### What onSend receives

The `SendPayload` object always contains `text`. A reply adds `replyToId`.
Only one attachment field is present, and only when files are selected.

| Field           | Type       | When included                                                                       |
| --------------- | ---------- | ----------------------------------------------------------------------------------- |
| `text`          | `string`   | Original input including whitespace. A file can be sent with an empty caption.      |
| `replyToId`     | `string`   | ID of the row selected for a built-in reply or the ID of your controlled quote.     |
| `files`         | `File[]`   | Local selection with `withAttachments`. Use `FormData` to upload the file contents. |
| `attachmentIds` | `string[]` | Ready files in the controlled `attachments` array, in display order.                |
| `attachmentId`  | `string`   | A single ready `attachment` supplied by your app.                                   |

### Updating a wrapper from 0.19

Use `React.ComponentProps<typeof ChatInput>` for a wrapper that supports both
modes. This keeps the controlled writer check. `ChatInputProps` remains an
extendable interface. Passing a value without either writer through a loose
wrapper locks editing and logs a warning unless explicitly read-only or disabled.

```tsx
import type { ComponentProps } from 'react';
import { ChatInput } from '@reglyph/chats';

export function SupportInput(props: ComponentProps<typeof ChatInput>) {
  return <ChatInput aria-label="Message to support" {...props} />;
}
```

A wrapper that always controls text can require both props with
`ChatInputProps & Required<Pick<ChatInputProps, 'value' | 'onValueChange'>>`.
Otherwise, handle an absent `value` and use `onValueChange?.(text)`.
When inspecting a send result, compare `await onSend(draft)` with `false`
because a successful request can now return the saved record.

## Pick several files

Set `withAttachments` to enable the paperclip, file drops and clipboard images.
The built-in picker keeps the selection in memory and passes the original
`File[]` in `onSend`. An empty selection produces the usual text payload.

```tsx
<ChatInput withAttachments onSend={enqueue} />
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

Each ready file in `attachments` must have a unique ID. If an uploader returns
the same ID twice, the composer marks the repeated file with
`labels.duplicateFile` and keeps the draft until you remove it.

For either controlled picker, pass `withAttachments` or an explicit policy.
Check the file again on your server before accepting an upload.

For a local message, import `createLocalAttachment` from `@reglyph/chats`
and set `attachments: files.map(createLocalAttachment)`. Your app owns the
resulting blob URLs. Call `URL.revokeObjectURL(file.url)` when the message
is discarded. See the [local example](../../../website/playground/src/components/Demo/Demo.tsx).

## Upload before sending

With `onFilesSelect`, append one `DraftAttachment` per selected file. Keep the
order stable as uploads finish. The send action waits until every file is
ready, then passes `attachmentIds` in that order. Clear the controlled uploads
once your app accepts the message. Pass the uploaded descriptors
to [MessageList](../MessageList/README.md#replies-and-attachments) as `attachments`.

```tsx
<ChatInput
  withAttachments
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
  onSend={send}
  renderSendButton={({ buttonProps }) => <button {...buttonProps}>Send</button>}
/>
```

## API Reference

The ref and native attributes go to `<textarea>`. Set `disabled` or `readOnly` to lock all actions.

### Composer

| Prop            | Type                       | Default             | Description                                                                                   |
| --------------- | -------------------------- | ------------------- | --------------------------------------------------------------------------------------------- |
| `value`         | `string`                   | —                   | Controlled text. Pair with `onValueChange` or native `onChange` unless disabled or read-only. |
| `defaultValue`  | `string`                   | `""`                | Initial text in local mode.                                                                   |
| `onValueChange` | `(value: string) => void`  | —                   | Observe edits and local text resets.                                                          |
| `onSend`        | `ChatInputProps['onSend']` | **Required**        | Receives `SendPayload`. Return a boolean, nothing or a Promise.                               |
| `autoFocus`     | `boolean`                  | `false`             | Focuses the editable field on mount or when set to `true`.                                    |
| `error`         | `string`                   | —                   | Shows an alert and marks the field invalid.                                                   |
| `sendLabel`     | `string`                   | `"Send"`            | Accessible name of the send button.                                                           |
| `labels`        | `Partial<ChatInputLabels>` | English             | Overrides reply, file and status text.                                                        |
| `placeholder`   | `string`                   | `"Type a message…"` | Empty field hint.                                                                             |
| `aria-label`    | `string`                   | `"Message"`         | Accessible name of the editor.                                                                |

### Replies

| Prop           | Type         | Default | Description                                                                                 |
| -------------- | ------------ | ------- | ------------------------------------------------------------------------------------------- |
| `replyTo`      | `Quote`      | —       | Original ID, `state: 'available'`, author and excerpt. An unavailable quote blocks sending. |
| `onClearReply` | `() => void` | —       | Called when the user cancels the reply. Clear controlled selection here.                    |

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
