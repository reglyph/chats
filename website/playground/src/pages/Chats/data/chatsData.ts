import type { ChatMessage, DialogSummary } from '@reglyph/chats';
import sample from './chats.json?raw';

export const files = {
  'Chats.jsx': `<ChatContainer
  theme={theme}
  accent={accent}
  withScrollbar={scrollbar}
>
  <ChatSidebar>
    <Search
      placeholder="Search"
      value={query}
      onValueChange={setQuery}
    />
    <DialogList
      items={matches}
      activeId={active}
      onSelect={open}
      filtered={filtered}
      formatTime={formatTime}
      renderCard={renderCard}
    />
  </ChatSidebar>
  <ChatContainer
    theme={theme}
    accent={accent}
    style={{ '--rg-radius-message': radius }}
  >
    <ChatHeader
      heading={heading}
      subtitle={presence}
      avatar={portrait}
      actions={actions}
    />
    <MessageList
      messages={messages}
      renderMessage={renderMessage}
      renderMeta={renderMeta}
    />
    <ChatInput
      placeholder="Type something..."
      autoFocus={autoFocus}
      withAttachments={attachments}
      disabled={disabled}
      value={draft}
      onValueChange={setDraft}
      onSend={send}
      renderSendButton={renderSendButton}
    />
  </ChatContainer>
</ChatContainer>`,
  'chats.json': sample,
};

export type Entry = ChatMessage & {
  forwarded?: { name: string; lines: string[] }[];
};

export interface Contact extends DialogSummary {
  name: string;
  photo?: number;
  pinned: boolean;
  muted: boolean;
  typing: boolean;
  messages: Entry[];
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readMessage(
  value: unknown,
  now: number,
  index: number,
  name: string,
): Entry {
  const label = `${name}, message ${index + 1}`;
  if (!record(value)) throw new Error(`${label} must be an object.`);
  const { id, minutesAgo, type, text, forwarded } = value;
  if (
    id !== undefined &&
    (typeof id !== 'string' || !id.trim() || id.startsWith('local-'))
  )
    throw new Error(
      `${label} needs a nonempty string id without the local- prefix.`,
    );
  if (typeof minutesAgo !== 'number' || minutesAgo < 0)
    throw new Error(`${label} needs a non-negative number in minutesAgo.`);
  const date = new Date(now - minutesAgo * 60000);
  if (!Number.isFinite(date.getTime()))
    throw new Error(`${label} has an out-of-range timestamp.`);
  if (typeof text !== 'string' || (type !== 'incoming' && type !== 'outgoing'))
    throw new Error(`${label} needs text and an incoming or outgoing type.`);
  const message: Entry = {
    // Older examples omitted IDs. An insertion must never retarget a reply.
    id: id ?? 'sample-' + JSON.stringify([minutesAgo, type, text, forwarded]),
    text,
    createdAt: date.toISOString(),
    ...(type === 'outgoing' ? { type, delivery: 'seen' } : { type }),
  };
  if (forwarded !== undefined) {
    if (!Array.isArray(forwarded) || !forwarded.length)
      throw new Error(`${label} needs a list of forwarded messages.`);
    message.forwarded = forwarded.map((part) => {
      if (
        !record(part) ||
        typeof part.name !== 'string' ||
        !Array.isArray(part.lines) ||
        !part.lines.length ||
        !part.lines.every((line) => typeof line === 'string')
      )
        throw new Error(
          `${label} needs a sender name and text lines for each forwarded message.`,
        );
      return { name: part.name, lines: part.lines };
    });
  }
  return message;
}

// Both the list and the conversation use the same last message, including file-only sends.
export function messageHistory(messages: Entry[]) {
  const last = messages[messages.length - 1];
  return {
    messages,
    updatedAt: last?.createdAt,
    preview:
      last?.text.trim() ||
      last?.attachments?.map((file) => file.name).join(', '),
  };
}

export function readChats(source: string, now: number): Contact[] {
  if (source.length > 65536)
    throw new Error('Use up to 65,536 characters of chat data.');
  let rows: unknown;
  try {
    rows = JSON.parse(source);
  } catch {
    throw new Error('Check the JSON syntax in chats.json.');
  }
  if (!Array.isArray(rows) || !rows.length || rows.length > 100)
    throw new Error('Use a JSON array with 1 to 100 chats.');

  const ids = new Set<string>();
  return rows.map((row, index) => {
    if (!record(row)) throw new Error(`Chat ${index + 1} must be an object.`);
    const {
      id,
      name,
      photo,
      messages,
      online = false,
      pinned = false,
      muted = false,
      typing = false,
      unreadCount = 0,
    } = row;
    if (typeof id !== 'string' || !id.trim() || ids.has(id))
      throw new Error(`Chat ${index + 1} needs a unique string id.`);
    ids.add(id);
    if (typeof name !== 'string' || !name.trim())
      throw new Error(`Chat ${index + 1} needs a name.`);
    if (
      photo !== undefined &&
      (typeof photo !== 'number' ||
        !Number.isInteger(photo) ||
        photo < 0 ||
        photo > 8)
    )
      throw new Error(
        `${name} needs a photo number from 0 to 8, or omit photo for initials.`,
      );
    if (
      typeof online !== 'boolean' ||
      typeof muted !== 'boolean' ||
      typeof pinned !== 'boolean' ||
      typeof typing !== 'boolean'
    )
      throw new Error(
        `Use true or false for online, muted, pinned and typing in ${name}.`,
      );
    if (
      typeof unreadCount !== 'number' ||
      !Number.isSafeInteger(unreadCount) ||
      unreadCount < 0
    )
      throw new Error(`${name} needs a non-negative integer for unreadCount.`);
    if (!Array.isArray(messages))
      throw new Error(`${name} needs a messages array.`);
    const [first, ...rest] = name.trim().split(/\s+/);
    const entries = messages.map((message, i) =>
      readMessage(message, now, i, name),
    );
    if (new Set(entries.map((message) => message.id)).size !== entries.length)
      throw new Error(
        `${name} needs a unique message id for each row. Give identical messages distinct IDs.`,
      );
    entries.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    return {
      id,
      name: name.trim(),
      photo,
      pinned,
      muted,
      typing,
      unreadCount,
      title: rest.length ? first + ' ' + rest[rest.length - 1][0] + '.' : first,
      status: online ? 'online' : 'offline',
      ...messageHistory(entries),
    };
  });
}
