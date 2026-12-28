import { useEffect, useState } from 'react';
import {
  ChatInput,
  MessageList,
  createLocalAttachment,
  type Attachment,
  type ChatMessage,
  type DraftAttachment,
  type SendPayload,
} from '@reglyph/chats';

type Variant = 'album' | 'ready' | 'uploading' | 'failed';

export default function Attachments({
  variant = 'album',
}: {
  variant?: Variant;
}) {
  if (variant === 'album') return <Album />;
  return <FileDraft key={variant} initial={drafts[variant]} />;
}

function Album() {
  const { messages, sendMessage } = useAlbum();

  return (
    <>
      <MessageList
        messages={messages}
        style={{ flex: 'auto', maxHeight: 400 }}
      />
      <ChatInput withAttachments onSend={sendMessage} />
    </>
  );
}

function useAlbum() {
  const [messages, setMessages] = useState(initialMessages);
  const [urls] = useState(() => new Set<string>());

  useEffect(() => {
    return function releasePreviews() {
      for (const url of urls) URL.revokeObjectURL(url);
    };
  }, [urls]);

  function sendMessage({ text, files }: SendPayload) {
    const attachments = files?.map(createLocalAttachment);
    for (const file of attachments ?? []) urls.add(file.url);

    const message: ChatMessage = {
      id: crypto.randomUUID(),
      type: 'outgoing',
      text,
      createdAt: new Date().toISOString(),
      ...(attachments && { attachments }),
    };
    setMessages((current) => [...current, message]);
  }

  return { messages, sendMessage };
}

function FileDraft({ initial }: { initial: DraftAttachment }) {
  const { draft, selectFile, retryUpload, removeFile, sendMessage, status } =
    useFileDraft(initial);
  const attachment = draft ? { attachment: draft } : {};

  return (
    <>
      <ChatInput
        defaultValue="Here are the order details."
        {...attachment}
        filePolicy={policy}
        onFileSelect={selectFile}
        onRetryUpload={retryUpload}
        onRemoveAttachment={removeFile}
        onSend={sendMessage}
      />
      <div role="status">{status}</div>
    </>
  );
}

function useFileDraft(initial: DraftAttachment) {
  const [draft, setDraft] = useState<DraftAttachment | undefined>(initial);
  const [status, setStatus] = useState('');

  function selectFile(file: File) {
    setDraft(prepareFile(file));
  }

  function retryUpload() {
    setDraft(drafts.ready);
  }

  function removeFile() {
    setDraft(undefined);
  }

  function sendMessage({ text, attachmentId }: SendPayload) {
    const sent =
      attachmentId && draft?.state === 'ready' ? draft.file.name : text;
    setStatus('Sent locally · ' + sent);
    removeFile();
  }

  return { draft, selectFile, retryUpload, removeFile, sendMessage, status };
}

const policy = { accept: ['text/plain'], maxBytes: 1024 * 1024 };

function prepareFile({ name, size, type }: File): DraftAttachment {
  if (!size || !policy.accept.includes(type) || size > policy.maxBytes) {
    return {
      state: 'failed',
      name,
      error: 'Choose a nonempty text file up to 1 MiB.',
      retryable: false,
    };
  }

  // This preview uses a local ID. In an app, use the upload response.
  return { state: 'ready', file: { ...file, name, size } };
}

const file: Attachment = {
  id: 'demo',
  kind: 'file',
  name: 'details.txt',
  size: 2100,
};
const drafts: Record<Exclude<Variant, 'album'>, DraftAttachment> = {
  ready: { state: 'ready', file },
  uploading: { state: 'uploading', name: file.name },
  failed: { state: 'failed', name: file.name, error: 'Connection lost' },
};

const initialMessages: ChatMessage[] = [
  {
    id: '1',
    createdAt: '2026-03-04T20:30:00Z',
    type: 'incoming',
    text: 'Could you send the photos and the itinerary?',
  },
];
