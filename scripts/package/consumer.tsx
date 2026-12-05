import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ChatContainer,
  ChatHeader,
  ChatInput,
  Image,
  MessageList,
  type ChatMessage,
  type ImageProps,
} from '@reglyph/chats';
import '@reglyph/chats/styles.css';

const imageProps: ImageProps = {
  alt: 'Support',
  src: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==',
  variant: 'circle',
};

function Chat({ theme }: { theme: 'light' | 'dark' }) {
  const [value, setValue] = useState('');
  const [messages, setMessages] = useState<readonly ChatMessage[]>([
    {
      id: 'order',
      type: 'outgoing',
      text: 'Order confirmed',
      createdAt: '2026-01-02T03:04:00.000Z',
    },
  ]);
  const custom = theme === 'light';
  const heading = custom ? 'Orders' : 'Billing';

  return (
    <ChatContainer
      aria-label={heading}
      theme={theme}
      style={custom ? { '--rg-accent': '#6748b8' } : undefined}
    >
      <ChatHeader heading={heading} />
      <MessageList
        messages={messages}
        aria-label="Conversation"
        renderBody={({ message, defaultNode }) =>
          custom && message.id === 'order' ? (
            <strong>Order #42</strong>
          ) : (
            defaultNode
          )
        }
        renderMeta={({ message, defaultNode }) => (
          <>
            {defaultNode}
            {message.id === 'order' && <span>Delivered</span>}
          </>
        )}
      />
      <ChatInput
        aria-label="Draft"
        sendLabel="Submit"
        value={value}
        onValueChange={setValue}
        onSend={({ text }) => {
          setMessages((previous) => [
            ...previous,
            {
              id: String(previous.length),
              type: 'outgoing',
              text,
              createdAt: '2026-01-02T03:05:00Z',
            },
          ]);
          setValue('');
        }}
      />
    </ChatContainer>
  );
}

export function Consumer() {
  const [visible, setVisible] = useState(true);

  return (
    <>
      <button type="button" onClick={() => setVisible(!visible)}>
        Toggle image
      </button>
      {visible && <Image {...imageProps} />}
      <Chat theme="light" />
      <Chat theme="dark" />
    </>
  );
}

createRoot(document.getElementById('root')!).render(<Consumer />);
