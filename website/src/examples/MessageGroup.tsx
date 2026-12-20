import { Avatar, Message, MessageGroup } from '@reglyph/chats';

type Variant = 'incoming' | 'outgoing' | 'no avatar';

export default function Replies({
  variant = 'incoming',
}: {
  variant?: Variant;
}) {
  const type = variant === 'outgoing' ? 'outgoing' : 'incoming';
  return (
    <MessageGroup
      type={type}
      avatar={
        variant !== 'no avatar' && <Avatar name="Taylor Reed" decorative />
      }
    >
      <Message type={type}>
        <Message.Sender name="Taylor Reed" />
        <Message.Body>Welcome back!</Message.Body>
      </Message>
      <Message type={type}>
        <Message.Body>How can I help?</Message.Body>
      </Message>
    </MessageGroup>
  );
}
