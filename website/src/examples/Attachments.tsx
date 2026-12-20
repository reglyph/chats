import { useEffect, useState } from 'react';
import {
  ChatInput,
  MessageList,
  createLocalAttachment,
  type Attachment,
  type ChatMessage,
  type DraftAttachment,
} from '@reglyph/chats';

const file: Attachment = {
  id: 'demo',
  kind: 'file',
  name: 'details.txt',
  size: 2100,
};
const drafts: Record<string, DraftAttachment> = {
  ready: { state: 'ready', file },
  uploading: { state: 'uploading', name: file.name },
  failed: { state: 'failed', name: file.name, error: 'Connection lost' },
};

export default function Attachments({
  variant = 'album',
}: {
  variant?: string;
}) {
  if (variant === 'album') return <Album />;
  return <FileDraft key={variant} initial={drafts[variant]} />;
}

function Album() {
  const [text, setText] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      createdAt: '2026-03-04T20:30:00Z',
      type: 'incoming',
      text: 'Could you send the photos and the itinerary?',
    },
  ]);
  const [urls] = useState(() => new Set<string>());
  useEffect(
    () => () => urls.forEach((url) => URL.revokeObjectURL(url)),
    [urls],
  );

  return (
    <>
      <MessageList
        messages={messages}
        style={{ flex: 'auto', maxHeight: 400 }}
      />
      <ChatInput
        withAttachments
        value={text}
        onValueChange={setText}
        onSend={({ text, files }) => {
          const attachments = files?.map(createLocalAttachment);
          attachments?.forEach((file) => urls.add(file.url));
          const createdAt = new Date().toISOString();
          setMessages((rows) => [
            ...rows,
            {
              id: String(rows.length + 1),
              createdAt,
              type: 'outgoing',
              text,
              attachments,
            },
          ]);
          setText('');
        }}
      />
    </>
  );
}

function FileDraft({ initial }: { initial: DraftAttachment }) {
  const [text, setText] = useState('Here are the order details.');
  const [sent, setSent] = useState('');
  const [draft, setDraft] = useState<DraftAttachment | undefined>(initial);
  const policy = { accept: ['text/plain'], maxBytes: 1024 * 1024 };

  return (
    <>
      <ChatInput
        value={text}
        onValueChange={setText}
        attachment={draft}
        filePolicy={policy}
        onFileSelect={({ name, size, type }) => {
          if (!policy.accept.includes(type) || size > policy.maxBytes) {
            setDraft({
              state: 'failed',
              name,
              error: 'Choose a text file up to 1 MiB.',
              retryable: false,
            });
            return;
          }
          // This preview uses a local ID. In an app, use the upload response.
          setDraft({ state: 'ready', file: { ...file, name, size } });
        }}
        onRetryUpload={() => setDraft({ state: 'ready', file })}
        onRemoveAttachment={() => setDraft(undefined)}
        onSend={({ text, attachmentId }) => {
          setSent(
            attachmentId && draft?.state === 'ready' ? draft.file.name : text,
          );
          setText('');
          setDraft(undefined);
        }}
      />
      <div role="status">{sent && 'Sent locally · ' + sent}</div>
    </>
  );
}
