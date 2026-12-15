import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ChatContainer,
  ChatInput,
  MessageList,
  type ChatMessage,
} from '@reglyph/chats';
import './custom.css';

export function CustomChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState('');
  return (
    <ChatContainer aria-label="Custom CSS example" className="custom">
      <a href={import.meta.env.BASE_URL}>← Playground</a>
      <h1>Custom CSS</h1>
      <p>
        This page uses only custom.css. Type a message and press Enter to try
        it.
      </p>
      <MessageList
        aria-label="Messages"
        className="history"
        messages={messages}
        renderMessage={({ message }) => (
          <p>
            <b>You</b> {message.text}
          </p>
        )}
      />
      <form aria-label="Host form">
        <ChatInput
          aria-label="Message"
          placeholder="Type a message…"
          sendLabel="Send"
          value={text}
          onValueChange={setText}
          renderSendButton={({ buttonProps }) => (
            <button {...buttonProps}>Send</button>
          )}
          onSend={({ text }) => {
            const createdAt = new Date().toISOString();
            setMessages((rows) => [
              ...rows,
              { id: String(rows.length), type: 'outgoing', createdAt, text },
            ]);
            setText('');
          }}
        />
      </form>
    </ChatContainer>
  );
}

createRoot(document.getElementById('root')!).render(<CustomChat />);
