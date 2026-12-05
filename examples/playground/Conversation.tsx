import { useState } from 'react';
import {
  ChatContainer,
  ChatHeader,
  ChatInput,
  MessageList,
  type ChatContainerProps,
  type ChatHeaderProps,
  type ChatInputProps,
  type MessageListProps,
  type SendPayload,
} from '@reglyph/chats';
import '@reglyph/chats/styles.css';

interface ConversationProps extends ChatContainerProps {
  header: ChatHeaderProps;
  feed: MessageListProps;
  commit: (draft: SendPayload) => boolean;
  disabled?: boolean;
  renderSendButton?: ChatInputProps['renderSendButton'];
}

export function Conversation({
  header,
  feed,
  commit,
  disabled,
  renderSendButton,
  ...container
}: ConversationProps) {
  const [text, setText] = useState('');
  const [error, setError] = useState('');

  return (
    <ChatContainer {...container}>
      <ChatHeader {...header} />
      <MessageList aria-label="Переписка" {...feed} />
      <ChatInput
        aria-label="Сообщение"
        placeholder="Напишите сообщение…"
        sendLabel="Отправить"
        disabled={disabled}
        error={error}
        value={text}
        renderSendButton={renderSendButton}
        onValueChange={(value) => {
          setText(value);
          setError('');
        }}
        onSend={(payload) => {
          if (!commit(payload)) {
            setError('Не удалось отправить. Попробуйте ещё раз.');
            return;
          }
          setText('');
          setError('');
        }}
      />
    </ChatContainer>
  );
}
