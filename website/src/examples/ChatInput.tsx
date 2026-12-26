import { useState } from 'react';
import {
  ChatInput,
  Message,
  type DraftAttachment,
  type Quote,
} from '@reglyph/chats';

type Variant =
  | 'online'
  | 'attachments'
  | 'reply'
  | 'offline'
  | 'disabled'
  | 'custom';

export default function Composer({
  variant = 'online',
}: {
  variant?: Variant;
}) {
  const [draft, setDraft] = useState('Is my order ready?');
  const [error, setError] = useState('');
  const [sent, setSent] = useState('');
  const [quote, setQuote] = useState<Quote | undefined>({
    id: '1',
    state: 'available',
    author: 'Alex',
    excerpt: 'Can you share your receipt?',
  });
  const [file, setFile] = useState<DraftAttachment | undefined>({
    state: 'ready',
    file: { id: '2', kind: 'file', name: 'receipt.pdf', size: 42600 },
  });
  return (
    <>
      {sent && (
        <Message type="outgoing">
          <Message.Body>{sent}</Message.Body>
        </Message>
      )}
      <ChatInput
        withAttachments={variant === 'attachments' || variant === 'reply'}
        value={draft}
        disabled={variant === 'disabled'}
        error={variant === 'offline' ? error : ''}
        replyTo={variant === 'reply' ? quote : undefined}
        onClearReply={() => setQuote(undefined)}
        {...(variant === 'reply' && file && { attachment: file })}
        onRemoveAttachment={() => setFile(undefined)}
        onValueChange={(value) => {
          setDraft(value);
          setError('');
        }}
        onSend={({ text, attachmentId, files }) => {
          if (variant === 'offline') {
            setError('Could not send. Switch to Online and try again.');
            return false;
          }
          setSent(
            attachmentId && file?.state === 'ready'
              ? [file.file.name, text].join(' ')
              : [...(files ?? []).map((item) => item.name), text].join(' '),
          );
          if (variant === 'reply') {
            setFile(undefined);
            setQuote(undefined);
          }
          setDraft('');
          setError('');
          return true;
        }}
        renderSendButton={({ buttonProps, defaultNode }) =>
          variant === 'custom' ? (
            <button {...buttonProps}>Send</button>
          ) : (
            defaultNode
          )
        }
      />
    </>
  );
}
