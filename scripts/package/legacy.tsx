import { createRoot } from 'react-dom/client';
import { Message, MessageBody, MessageSender } from '@reglyph/chats';

// 0.2.0 loads its own styles. Add the CSS import when migrating this fixture.
export function Conversation() {
  return (
    <>
      <Message type="incoming" className="order-message">
        <Message.Sender name="Alex" />
        <Message.Body>Order ready?</Message.Body>
      </Message>
      <Message type="outgoing">
        <MessageSender name="Support" />
        <MessageBody>Yes, ready for pickup.</MessageBody>
      </Message>
    </>
  );
}

createRoot(document.getElementById('root')!).render(<Conversation />);
