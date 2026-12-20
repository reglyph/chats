import { useState } from 'react';
import {
  ChatInput,
  type Attachment,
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
  variant = 'ready',
}: {
  variant?: string;
}) {
  return <FileDraft key={variant} initial={drafts[variant]} />;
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
