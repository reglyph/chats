# ChatInput

`ChatInput` is a controlled textarea with a send button. Keep the draft in your application and clear it when your queue accepts the message. A rejected send leaves the text available for editing.

```tsx
import { useState } from 'react';
import { ChatInput, type SendPayload } from '@reglyph/chats';
import '@reglyph/chats/styles.css';

type Props = { commit: (payload: SendPayload) => boolean };

export function Composer({ commit }: Props) {
  const [text, setText] = useState('');
  const [error, setError] = useState('');

  return (
    <ChatInput
      value={text}
      error={error}
      onValueChange={setText}
      onSend={(payload) => {
        if (commit(payload)) {
          setText('');
          setError('');
        } else {
          setError('Could not queue this message. Try again.');
        }
      }}
    />
  );
}
```

## Input and keyboard behavior

- `onValueChange(text)` receives each edit. `onSend({ text })` preserves line breaks and surrounding spaces.
- Enter sends. Shift+Enter inserts a line break. Confirming an IME composition, holding Enter or double-clicking the send button never triggers an extra send.
- Blank drafts require a ready file. Disabled and read-only composers block all actions. The buttons use `type="button"` so they can sit inside a host form. Sending, removing a preview and retrying an upload return focus to the textarea.
- `error` displays an alert, marks the field invalid and preserves any existing `aria-describedby` references.
- The ref, `className`, `style` and native textarea attributes apply to the field. Call `preventDefault()` in `onChange` or `onKeyDown` to cancel the corresponding built-in action.

## Reply with a file

Keep the text, one optional quote and one optional attachment together in each conversation's draft. The [HTTP playground](../../../examples/playground/HttpDemo.tsx) connects the editor to the reference client.

`client` and `upload` below are host code. The optional uploader receives
`(file, { dialogId, signal })` and resolves to an `Attachment`. Without that
callback the reference client uses `adapter.upload`. The [archive consumer](../../../scripts/package/consumer.tsx)
also demonstrates an independent file handler using only public UI types.
Key the editor by conversation to reset transient input and composition
state. Keep the draft in the host so it survives remounting.

```tsx
<ChatInput
  value={state.draft}
  onValueChange={(text) => client.setDraft(text)}
  replyTo={state.replyTo}
  onClearReply={() => client.setReply()}
  filePolicy={state.filePolicy}
  attachment={state.attachment}
  onFileSelect={(file) => void client.selectFile(file, upload)}
  onRetryUpload={() => void client.retryUpload(upload)}
  onRemoveAttachment={() => client.removeAttachment()}
  onSend={(payload) => client.commit(payload)}
/>
```

- Set `replyTo` to an available `Quote` with the original message's server ID, author and excerpt. If access changes, pass `{ state: 'unavailable', id }`. This removes the old text and blocks sending until the user clears the quote.
- Supply both `onFileSelect` and a `filePolicy` with a nonempty `accept` list and positive `maxBytes`. The paperclip shows these limits before selection. Picking a file calls the handler once, including when the same file is selected again.
- Validate the file in the application and on the server. Pass `{ state: 'uploading', name }` during upload. For an error, pass `{ state: 'failed', name, error }`. Retry appears only with a handler and a retryable failure. Set `retryable: false` for invalid files. Both states block sending and leave the text editable.
- Pass `{ state: 'ready', file }` after upload. The user can send the file alone or with text. The payload includes `text`, plus `attachmentId` and `replyToId` when present. Clear all three draft fields only after accepting the send.

Use an optional `previewUrl` for an uploading or failed image. A ready image uses `file.url`. Both the default preview and `renderAttachment` receive only relative paths, host-created blob URLs and HTTPS origins listed in `trustedAttachmentOrigins`. A blocked or broken thumbnail leaves the filename visible. Cancel replaced uploads, ignore stale results and revoke local object URLs when no longer needed.

Override `labels` to translate the actions, statuses, `replyingTo(author)` and `fileLimits(policy)`. Use `formatFileSize(bytes)` to change the displayed size. The `renderReply` and `renderAttachment` callbacks receive the current `replyTo` or `attachment` and a `defaultNode`. They replace the preview content while keeping the removal and retry buttons. Include an accessible error in a custom failure preview. Customize the paperclip with `renderAttachButton` using the button pattern below.

## Replace the send button

Use `aria-label`, `placeholder` and `sendLabel` to localize the default labels “Message”, “Type a message…” and “Send”. Return `defaultNode` to keep the paper plane. Spread `buttonProps` on a replacement button to retain its ref, accessible name, type, disabled state, styles and click handler.

```tsx
<ChatInput
  value={text}
  onValueChange={setText}
  onSend={handleSend}
  aria-label="Your message"
  placeholder="Write a reply…"
  sendLabel="Send reply"
  renderSendButton={({ buttonProps }) => (
    <button {...buttonProps}>{buttonProps['aria-label']}</button>
  )}
/>
```

Set `--rg-accent`, `--rg-on-accent`, `--rg-radius-input` and `--rg-icon-size` on a parent to customize a single composer.
