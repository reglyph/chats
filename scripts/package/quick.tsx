import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { ChatMessage, SendPayload } from '@reglyph/chats';
import { Chat } from './Chat.js';

export function App() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  async function sendMessage({ text, replyToId }: SendPayload) {
    // Stand in for a server that returns a confirmed row with its quote.
    const original = messages.find((row) => row.id === replyToId);
    const message: ChatMessage = {
      id: String(messages.length + 1),
      createdAt: new Date().toISOString(),
      text,
      type: 'outgoing',
      ...(original && {
        replyTo: {
          id: original.id,
          author: 'You',
          state: 'available',
          excerpt: original.text,
        },
      }),
    };
    setMessages((rows) => [...rows, message]);
    return message;
  }
  return <Chat messages={messages} sendMessage={sendMessage} />;
}

createRoot(document.getElementById('root')!).render(<App />);
