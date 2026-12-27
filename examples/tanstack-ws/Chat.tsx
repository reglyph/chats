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

type Props = {
  role: Role;
  onSent: (event: Exchange) => void;
};

export function Chat({ role, onSent }: Props) {
  const { connected, messages, loading, error, retry, disabled, sendMessage } =
    useRoomMessages(role, onSent);
  const { label, heading, subtitle } = participants[role];
  const status = connected ? 'Connected' : 'Connecting…';

  return (
    <ChatContainer height={500} conversationId={role} aria-label={label}>
      <ChatHeader
        heading={heading}
        subtitle={subtitle}
        actions={
          <span className="connection" data-online={connected}>
            {status}
          </span>
        }
      />
      <MessageList
        messages={messages}
        loading={loading}
        error={error}
        {...retry}
      />
      <ChatInput onSend={sendMessage} disabled={disabled} maxLength={2000} />
    </ChatContainer>
  );
}

function useRoomMessages(role: Role, onSent: Props['onSent']) {
  const room = useRoom(role);
  const history = useQuery({
    queryKey: room.key,
    queryFn: room.history,
    enabled: room.connected,
    retry: 3,
    refetchOnWindowFocus: false,
  });
  const { mutateAsync: sendMessage } = useMutation({
    mutationFn: room.send,
    onSuccess: (receipt, draft) => onSent({ role, draft, receipt }),
    retry: false,
  });

  function onRetryLoad() {
    void history.refetch();
  }

  return {
    connected: room.connected,
    messages: history.data ?? [],
    loading: history.isPending,
    error: history.isError && 'Could not load history.',
    retry: room.connected && !history.isFetching ? { onRetryLoad } : {},
    disabled: !room.connected || history.isPending || history.isError,
    sendMessage,
  };
}

const participants = {
  agent: { label: 'Agent chat', heading: 'Maya Chen', subtitle: 'Customer' },
  customer: {
    label: 'Customer chat',
    heading: 'Alex Reed',
    subtitle: 'Store support',
  },
};
