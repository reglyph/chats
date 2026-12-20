import { Message, type MessageType } from '@reglyph/chats';

export default function Bubble({
  variant = 'incoming',
}: {
  variant?: MessageType;
}) {
  if (variant === 'system') return <Message type="system">Today</Message>;

  return (
    <Message type={variant}>
      {variant === 'incoming' && <Message.Sender name="Ari" />}
      <Message.Body>
        {variant === 'incoming'
          ? 'Is order #123 ready?'
          : 'Yes, you can pick it up today.'}
      </Message.Body>
      <Message.Meta>
        <Message.Time dateTime="2026-03-15T13:05:00Z">13:05</Message.Time>
        {variant === 'outgoing' && 'Seen'}
      </Message.Meta>
    </Message>
  );
}
