import { useState } from 'react';
import {
  Avatar,
  ChatContainer,
  ChatHeader,
  ChatInput,
  MessageList,
  type ChatMessage,
} from '@reglyph/chats';
import cat from '../../playground/src/assets/cat.svg?url';
import './live-chat.css';

const history: ChatMessage[] = [
  {
    id: '1',
    type: 'incoming',
    text: 'Still up for skating tonight?',
    createdAt: '2026-01-03T17:01:00Z',
  },
  {
    id: '2',
    type: 'outgoing',
    text: 'Yes! What time?',
    createdAt: '2026-01-03T17:02:00Z',
  },
  {
    id: '3',
    type: 'incoming',
    text: 'Meet me at the main entrance at seven?',
    createdAt: '2026-01-03T17:03:00Z',
  },
];

const accents = [
  ['Neutral', 'var(--sl-color-gray-1)'],
  ['Cyan', 'var(--docs-brand)'],
  ['Blue', 'var(--docs-blue)'],
  ['Violet', 'var(--docs-violet)'],
];

export default function LiveChat() {
  const [accent, setAccent] = useState(accents[0][1]);
  const [messages, setMessages] = useState(history);

  return (
    <div className="live-chat" data-pagefind-ignore="">
      <ChatContainer
        aria-label="Local chat preview"
        style={{ '--rg-accent': accent }}
      >
        <ChatHeader
          avatar={<Avatar decorative name="Alex Morgan" src={cat} size={42} />}
          heading="Alex Morgan"
          subtitle={<span className="available">Online</span>}
          actions={
            <div className="palette" role="group" aria-label="Chat accent">
              {accents.map(([name, value]) => (
                <button
                  key={name}
                  type="button"
                  aria-label={name}
                  title={name}
                  style={{ color: value }}
                  aria-pressed={accent === value}
                  onClick={() => setAccent(value)}
                />
              ))}
            </div>
          }
        />
        <MessageList messages={messages} aria-label="Messages with Alex" />
        <ChatInput
          onSend={({ text, replyToId }) => {
            const original = messages.find((row) => row.id === replyToId);
            const createdAt = new Date().toISOString();
            setMessages((rows) => [
              ...rows,
              {
                id: String(rows.length + 1),
                type: 'outgoing',
                text,
                createdAt,
                replyTo: original && {
                  id: original.id,
                  state: 'available',
                  author: original.type === 'incoming' ? 'Alex Morgan' : 'You',
                  excerpt: original.text,
                },
              },
            ]);
          }}
        />
      </ChatContainer>
    </div>
  );
}
