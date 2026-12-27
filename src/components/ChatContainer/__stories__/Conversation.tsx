import { useConversation } from './useConversation.js';
import { Avatar } from '../../Avatar/index.js';
import { ChatHeader } from '../../ChatHeader/index.js';
import { ChatInput } from '../../ChatInput/index.js';
import {
  MessageList,
  type ChatMessage,
  type MessageRenderProps,
} from '../../MessageList/index.js';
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

export function Conversation({
  style,
  withReplies,
  ...props
}: ChatContainerProps & { withReplies?: boolean }) {
  const { messages, sendMessage } = useConversation(history);

  return (
    <ChatContainer
      aria-label="Orders"
      height={400}
      {...props}
      style={{ width: '100%', maxWidth: 320, ...style }}
    >
      <ChatHeader
        heading="Taylor Reed"
        avatar={<Avatar decorative name="Taylor Reed" />}
        subtitle="Support"
      />
      <MessageList
        dateSeparators={false}
        withReplies={withReplies}
        messages={messages}
        renderBody={renderBody}
        renderMeta={renderMeta}
      />
      <ChatInput defaultValue="Thanks!" onSend={sendMessage} />
    </ChatContainer>
  );
}

function renderBody({ message, defaultNode }: MessageRenderProps) {
  return message.id === '3' ? <strong>{defaultNode}</strong> : defaultNode;
}

function renderMeta({ message, defaultNode }: MessageRenderProps) {
  return message.id === '3' ? <>{defaultNode} Seen</> : defaultNode;
}
