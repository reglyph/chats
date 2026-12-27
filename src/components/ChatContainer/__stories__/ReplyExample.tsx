import { useConversation } from './useConversation.js';
import { ChatHeader } from '../../ChatHeader/index.js';
import { ChatInput } from '../../ChatInput/index.js';
import { MessageList, type ChatMessage } from '../../MessageList/index.js';
import { ChatContainer, type ChatContainerProps } from '../index.js';

const initial: ChatMessage[] = [
  {
    id: 'order',
    type: 'incoming',
    text: 'Your headphones are ready for pickup.',
    author: { id: 'agent', name: 'Taylor Reed' },
    createdAt: '2026-01-03T08:27:00Z',
  },
];

export function ReplyExample(props: ChatContainerProps) {
  const { messages, sendMessage, payload } = useConversation(initial);
  const lastDraft = JSON.stringify(payload, null, 2);

  return (
    <>
      <ChatContainer {...props}>
        <ChatHeader heading="Support" />
        <MessageList messages={messages} />
        <ChatInput onSend={sendMessage} />
      </ChatContainer>
      <pre data-testid="payload">{lastDraft}</pre>
    </>
  );
}
