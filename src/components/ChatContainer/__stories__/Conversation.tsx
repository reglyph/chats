import { useState } from 'react';
import { Avatar } from '../../Avatar/index.js';
import { ChatHeader } from '../../ChatHeader/index.js';
import { ChatInput } from '../../ChatInput/index.js';
import { MessageList, type ChatMessage } from '../../MessageList/index.js';
import { ChatContainer, type ChatContainerProps } from '../index.js';

const history: ChatMessage[] = [
  { id: '1', type: 'system', createdAt: '2026-01-03T08:00:00Z', text: 'Today' },
  {
    id: '2',
    type: 'incoming',
    createdAt: '2026-01-03T08:25:00Z',
    text: 'Which order can I help with?',
  },
  {
    id: '3',
    type: 'outgoing',
    createdAt: '2026-01-03T08:26:00Z',
    text: 'Order #42',
  },
  {
    id: '4',
    type: 'incoming',
    createdAt: '2026-01-03T08:27:00Z',
    text: 'Your headphones are ready for pickup.',
  },
];

export function Conversation({ style, ...props }: ChatContainerProps) {
  const [messages, setMessages] = useState(history);
  const [draft, setDraft] = useState('Thanks!');
  return (
    <ChatContainer
      aria-label="Orders"
      {...props}
      style={{ width: 320, height: 400, ...style }}
    >
      <ChatHeader
        heading="Taylor Reed"
        avatar={<Avatar decorative name="Taylor Reed" />}
        subtitle="Support"
      />
      <MessageList
        dateSeparators={false}
        messages={messages}
        renderBody={({ message, defaultNode }) =>
          message.id === '3' ? <strong>{defaultNode}</strong> : defaultNode
        }
        renderMeta={({ message, defaultNode }) =>
          message.id === '3' ? <>{defaultNode} Seen</> : defaultNode
        }
      />
      <ChatInput
        value={draft}
        onValueChange={setDraft}
        onSend={({ text }) => {
          const createdAt = new Date().toISOString();
          setMessages((rows) => [
            ...rows,
            { id: String(rows.length + 1), text, createdAt, type: 'outgoing' },
          ]);
          setDraft('');
        }}
      />
    </ChatContainer>
  );
}
