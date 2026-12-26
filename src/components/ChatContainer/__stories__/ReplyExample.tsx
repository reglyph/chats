import { useState } from 'react';
import { ChatHeader } from '../../ChatHeader/index.js';
import { ChatInput, type SendPayload } from '../../ChatInput/index.js';
import { MessageList, type ChatMessage } from '../../MessageList/index.js';
import { ChatContainer, type ChatContainerProps } from '../index.js';

const initial: ChatMessage[] = [
  {
    id: 'order',
    type: 'incoming',
    text: 'Your headphones are ready for pickup.',
    author: { id: 'agent', name: 'Taylor Reed' },
    createdAt: '2026-01-03T08:27:00Z',
  },
];

export function ReplyExample(props: ChatContainerProps) {
  const [messages, setMessages] = useState(initial);
  const [payload, setPayload] = useState<SendPayload>();

  function sendMessage(draft: SendPayload) {
    setPayload(draft);
    // Simulate the row returned by the server.
    const original = messages.find((row) => row.id === draft.replyToId);
    const saved: ChatMessage = {
      id: String(messages.length),
      type: 'outgoing',
      text: draft.text,
      createdAt: new Date().toISOString(),
      replyTo: original && {
        state: 'available',
        id: original.id,
        author: original.author?.name ?? 'You',
        excerpt: original.text,
      },
    };
    setMessages((rows) => [...rows, saved]);
  }

  return (
    <>
      <ChatContainer {...props}>
        <ChatHeader heading="Support" />
        <MessageList messages={messages} />
        <ChatInput onSend={sendMessage} />
      </ChatContainer>
      <pre data-testid="payload">{JSON.stringify(payload, null, 2)}</pre>
    </>
  );
}
