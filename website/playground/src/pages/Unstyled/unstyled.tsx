import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ChatContainer,
  ChatInput,
  MessageList,
  type ChatMessage,
  type MessageRenderProps,
  type SendButtonRenderProps,
  type SendPayload,
} from '@reglyph/chats';
import '../../styles/custom.css';

export function CustomChat() {
  const { messages, sendMessage } = useLocalMessages();

  return (
    <ChatContainer className="custom">
      <a href={import.meta.env.BASE_URL}>← Playground</a>
      <h1>Custom CSS</h1>
      <p>
        This page uses only custom.css. Type a message and press Enter to try
        it.
      </p>
      <MessageList
        className="history"
        messages={messages}
        withReplies={false}
        renderMessage={renderMessage}
      />
      <form aria-label="Host form">
        <ChatInput
          placeholder="Write a message…"
          renderSendButton={renderSendButton}
          onSend={sendMessage}
        />
      </form>
    </ChatContainer>
  );
}

function renderMessage({ message }: MessageRenderProps) {
  return (
    <p>
      <b>You</b> {message.text}
    </p>
  );
}

function renderSendButton({ buttonProps }: SendButtonRenderProps) {
  return <button {...buttonProps}>Send</button>;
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

createRoot(document.getElementById('root')!).render(<CustomChat />);
