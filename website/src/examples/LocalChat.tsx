import { useState } from 'react';
import {
  ChatContainer,
  ChatInput,
  MessageList,
  type ChatMessage,
  type SendPayload,
} from '@reglyph/chats';
import '@reglyph/chats/styles.css';

export function LocalChat() {
  const { messages, sendMessage } = useLocalMessages();

  return (
    <ChatContainer aria-label="Notes" height={360}>
      <MessageList messages={messages} withReplies={false} />
      <ChatInput onSend={sendMessage} />
    </ChatContainer>
  );
}

function useLocalMessages() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  function sendMessage({ text }: SendPayload) {
    const message: ChatMessage = {
      id: crypto.randomUUID(),
      type: 'outgoing',
      text,
      createdAt: new Date().toISOString(),
    };

    setMessages((current) => [...current, message]);
  }

  return { messages, sendMessage };
}
