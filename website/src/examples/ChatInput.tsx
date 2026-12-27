import { useState } from 'react';
import {
  ChatInput,
  Message,
  type DraftAttachment,
  type Quote,
  type SendButtonRenderProps,
  type SendPayload,
} from '@reglyph/chats';

export default function Composer({
  variant = 'online',
}: {
  variant?: Variant;
}) {
  const draft = useDraft(variant);
  const withAttachments = variant === 'attachments' || variant === 'reply';
  const attachment = draft.file ? { attachment: draft.file } : {};

  function renderSendButton({
    buttonProps,
    defaultNode,
  }: SendButtonRenderProps) {
    if (variant !== 'custom') return defaultNode;
    return <button {...buttonProps}>Send</button>;
  }

  return (
    <>
      {draft.sent && (
        <Message type="outgoing">
          <Message.Body>{draft.sent}</Message.Body>
        </Message>
      )}
      <ChatInput
        defaultValue="Is my order ready?"
        disabled={variant === 'disabled'}
        withAttachments={withAttachments}
        error={draft.error}
        replyTo={draft.quote}
        onClearReply={draft.clearReply}
        onRemoveAttachment={draft.removeFile}
        onValueChange={draft.clearError}
        onSend={draft.sendMessage}
        {...attachment}
        renderSendButton={renderSendButton}
      />
    </>
  );
}

function useDraft(variant: Variant) {
  const [error, setError] = useState('');
  const [sent, setSent] = useState('');
  const [quote, setQuote] = useState<Quote | undefined>(initialQuote);
  const [file, setFile] = useState<DraftAttachment | undefined>(receipt);
  const replying = variant === 'reply';

  function clearReply() {
    setQuote(undefined);
  }

  function removeFile() {
    setFile(undefined);
  }

  function clearError() {
    setError('');
  }

  function sendMessage({ text, attachmentId, files }: SendPayload) {
    if (variant === 'offline') {
      setError('Could not send. Switch to Online and try again.');
      return false;
    }

    const names =
      attachmentId && file?.state === 'ready'
        ? [file.file.name]
        : (files ?? []).map((item) => item.name);
    setSent([...names, text].join(' '));

    if (replying) {
      removeFile();
      clearReply();
    }
    clearError();
    return true;
  }

  return {
    sent,
    error: variant === 'offline' ? error : '',
    quote: replying ? quote : undefined,
    file: replying ? file : undefined,
    clearReply,
    removeFile,
    clearError,
    sendMessage,
  };
}

const initialQuote: Quote = {
  id: '1',
  state: 'available',
  author: 'Alex',
  excerpt: 'Can you share your receipt?',
};

const receipt: DraftAttachment = {
  state: 'ready',
  file: { id: '2', kind: 'file', name: 'receipt.pdf', size: 42600 },
};

type Variant =
  | 'online'
  | 'attachments'
  | 'reply'
  | 'offline'
  | 'disabled'
  | 'custom';
