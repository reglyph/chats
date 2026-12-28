import { useState } from 'react';
import {
  Avatar,
  ChatContainer,
  ChatHeader,
  ChatInput,
  MessageList,
  type ChatMessage,
  type SendPayload,
} from '@reglyph/chats';
import { localMessage } from '../../playground/src/data/localMessage';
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
  const { messages, sendMessage } = usePreviewMessages();

  function renderAccent([name, value]: string[]) {
    function chooseAccent() {
      setAccent(value);
    }

    return (
      <button
        key={name}
        type="button"
        aria-label={name}
        title={name}
        style={{ color: value }}
        aria-pressed={accent === value}
        onClick={chooseAccent}
      />
    );
  }

  const choices = accents.map(renderAccent);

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
              {choices}
            </div>
          }
        />
        <MessageList messages={messages} aria-label="Messages with Alex" />
        <ChatInput onSend={sendMessage} />
      </ChatContainer>
    </div>
  );
}

function usePreviewMessages() {
  const [messages, setMessages] = useState(history);

  function sendMessage(draft: SendPayload) {
    const message = localMessage(draft, messages, 'Alex Morgan');
    setMessages((current) => [...current, message]);
  }

  return { messages, sendMessage };
}
