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
  const { messages, sendMessage } = useChatMessages();

  return (
    <ChatContainer aria-label="Support" height={420}>
      <ChatHeader heading="Support" />
      <MessageList messages={messages} />
      <ChatInput defaultValue="Hello!" onSend={sendMessage} />
    </ChatContainer>
  );
}

function useChatMessages() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  async function sendMessage(draft: SendPayload) {
    const saved = await saveMessage(draft);
    setMessages((current) => [...current, saved]);
  }

  return { messages, sendMessage };
}

async function saveMessage(draft: SendPayload): Promise<ChatMessage> {
  const response = await fetch('/api/messages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(draft),
  });

  if (!response.ok) throw new Error('Could not send message');
  return response.json();
}
