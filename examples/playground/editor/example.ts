import { useCallback, useState } from 'react';
import { parseChat } from './parseChat';
import type { ChatMessage } from '@reglyph/chats';

function example(heading: string, support: boolean, history: ChatMessage[]) {
  return {
    'Chat.jsx': `<ChatContainer
  className="panel"
  aria-label="${support ? 'Support chat' : 'Direct messages'}"
  theme={theme}
  style={{
    '--rg-accent': accent,
    '--rg-radius-message': radius,
  }}
>
  <ChatHeader
    heading="${heading}"
    subtitle={
      <span className="online">${support ? 'Support agent' : 'Online'}</span>
    }
    avatar={
      <Avatar name="${heading}" src={avatar} decorative />
    }
    actions={settings}
  />
  <MessageList
    aria-label="Messages"
    messages={messages}
    formatTime={formatTime}
    renderBody={renderBody}
    renderMeta={renderMeta}
  />
  <ChatInput
    aria-label="Message"
    placeholder="Type a message…"
    sendLabel="Send"
    disabled={disabled}
    error={error}
    value={draft}
    onValueChange={setDraft}
    onSend={send}
    renderSendButton={renderSendButton}
  />
</ChatContainer>`,
    'messages.json': JSON.stringify(history, null, 2),
  };
}

export type Example = ReturnType<typeof example>;
export type FileName = keyof Example;

function parseMessages(source: string): ChatMessage[] {
  if (source.length > 65536)
    throw new Error('Use up to 65,536 characters of message data.');
  let rows: unknown;
  try {
    rows = JSON.parse(source);
  } catch {
    throw new Error(
      'Check the JSON syntax. Use double quotes and remove trailing commas.',
    );
  }
  if (!Array.isArray(rows) || rows.length > 100)
    throw new Error('Use a JSON array with up to 100 messages.');

  const ids = new Set<string>();
  return rows.map((row, index) => {
    const { id, type, text, createdAt, author } = row ?? {};
    const label = `Message ${index + 1}`;
    if (
      typeof id !== 'string' ||
      !id.trim() ||
      id.startsWith('local-') ||
      ids.has(id)
    )
      throw new Error(
        `${label} needs a unique string id without the local- prefix.`,
      );
    ids.add(id);
    if (!['incoming', 'outgoing', 'system'].includes(type))
      throw new Error(`${label} needs an incoming, outgoing or system type.`);
    if (typeof text !== 'string')
      throw new Error(`${label} needs a text string.`);
    if (
      typeof createdAt !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/.test(
        createdAt,
      ) ||
      !Number.isFinite(Date.parse(createdAt))
    )
      throw new Error(
        `${label} needs an ISO timestamp with a time zone in createdAt.`,
      );
    if (
      author !== undefined &&
      (typeof author?.id !== 'string' || typeof author?.name !== 'string')
    )
      throw new Error(`${label} needs an author with a string id and name.`);
    return {
      id,
      type,
      text,
      createdAt,
      author: author && { id: author.id, name: author.name },
    };
  });
}

export function useExample(
  heading: string,
  support: boolean,
  history: ChatMessage[],
) {
  const [files] = useState(() => example(heading, support, history));
  const [renderChat, setRenderChat] = useState(() =>
    parseChat(files['Chat.jsx']),
  );
  const [messages, setMessages] = useState(history);

  // Parse before updating the preview so a partial edit leaves the chat usable.
  const apply = useCallback((file: FileName, source: string) => {
    if (file === 'Chat.jsx') {
      const render = parseChat(source);
      setRenderChat(() => render);
    } else {
      setMessages(parseMessages(source));
    }
  }, []);

  return { renderChat, messages, files, apply };
}
