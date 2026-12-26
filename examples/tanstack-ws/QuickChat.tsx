import { useState } from 'react';
import {
  ChatContainer,
  ChatHeader,
  ChatInput,
  MessageList,
  type ChatMessage,
  type SendPayload,
} from '@reglyph/chats';
import '@reglyph/chats/styles.css';

export function Chat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  async function sendMessage(draft: SendPayload) {
    const response = await fetch('/api/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(draft),
    });
    if (!response.ok) throw new Error('Could not send message');
    const saved: ChatMessage = await response.json();
    setMessages((rows) => [...rows, saved]);
  }

  return (
    <ChatContainer aria-label="Support" height={420}>
      <ChatHeader heading="Support" />
      <MessageList messages={messages} />
      <ChatInput defaultValue="Hello!" onSend={sendMessage} />
    </ChatContainer>
  );
}
