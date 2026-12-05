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
    <ChatContainer aria-label="Пример со своими стилями" className="custom">
      <a href="./">← Playground</a>
      <h1>Свои стили</h1>
      <p>
        Здесь подключён только custom.css. Введите сообщение и нажмите Enter.
      </p>
      <MessageList
        aria-label="Переписка"
        className="history"
        messages={messages}
        renderMessage={({ message }) => (
          <p>
            <b>Вы</b> {message.text}
          </p>
        )}
      />
      <form aria-label="Форма сайта">
        <ChatInput
          aria-label="Сообщение"
          placeholder="Напишите сообщение…"
          sendLabel="Отправить"
          value={text}
          onValueChange={setText}
          renderSendButton={({ buttonProps }) => (
            <button {...buttonProps}>Отправить</button>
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
