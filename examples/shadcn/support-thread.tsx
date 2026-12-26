'use client';

import {
  ChatContainer,
  ChatHeader,
  ChatInput,
  MessageList,
  type ChatContainerProps,
  type ChatInputProps,
  type ChatMessage,
} from '@reglyph/chats';
import { Button } from '@/components/ui/button';
import '@reglyph/chats/styles.css';
import './support-thread.css';

export interface SupportThreadProps {
  conversationId: string;
  messages: readonly ChatMessage[];
  onSend: ChatInputProps['onSend'];
  heading?: string;
  theme?: ChatContainerProps['theme'];
  height?: ChatContainerProps['height'];
  sendLabel?: string;
}

export function SupportThread({
  conversationId,
  messages,
  onSend,
  heading = 'Support',
  theme,
  height = 420,
  sendLabel = 'Send',
}: SupportThreadProps) {
  return (
    <ChatContainer
      className="support-thread"
      aria-label={heading}
      conversationId={conversationId}
      theme={theme}
      height={height}
    >
      <ChatHeader heading={heading} />
      <MessageList messages={messages} />
      <ChatInput
        onSend={onSend}
        sendLabel={sendLabel}
        renderSendButton={({ buttonProps }) => (
          <Button {...buttonProps} className="support-action">
            {buttonProps['aria-label']}
          </Button>
        )}
      />
    </ChatContainer>
  );
}
