import { useMutation, useQuery } from '@tanstack/react-query';
import {
  ChatContainer,
  ChatHeader,
  ChatInput,
  MessageList,
  type SendPayload,
} from '@reglyph/chats';
import { useRoom, type Receipt, type Role } from './room.js';

export type Exchange = { role: Role; draft: SendPayload; receipt: Receipt };

export function Chat({
  role,
  onSent,
}: {
  role: Role;
  onSent: (event: Exchange) => void;
}) {
  const room = useRoom(role);
  const {
    data: messages = [],
    isPending,
    isError,
  } = useQuery({
    queryKey: room.key,
    queryFn: room.history,
    enabled: room.connected,
    refetchOnWindowFocus: false,
  });
  const { mutateAsync: sendMessage } = useMutation({
    mutationFn: room.send,
    onSuccess: (receipt, draft) => onSent({ role, draft, receipt }),
    retry: false,
  });

  const agent = role === 'agent';
  return (
    <ChatContainer
      height={500}
      conversationId={role}
      aria-label={agent ? 'Agent chat' : 'Customer chat'}
    >
      <ChatHeader
        heading={agent ? 'Maya Chen' : 'Alex Reed'}
        subtitle={agent ? 'Customer' : 'Store support'}
        actions={
          <span className="connection" data-online={room.connected}>
            {room.connected ? 'Connected' : 'Connecting…'}
          </span>
        }
      />
      <MessageList
        messages={messages}
        loading={isPending}
        error={isError && 'Could not load history.'}
      />
      <ChatInput
        onSend={sendMessage}
        disabled={!room.connected || isPending || isError}
        maxLength={2000}
      />
    </ChatContainer>
  );
}
