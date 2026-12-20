import { Message, TypingIndicator } from '@reglyph/chats';

type Variant = 'typing' | 'idle' | 'custom';

export default function Activity({
  variant = 'typing',
}: {
  variant?: Variant;
}) {
  return (
    <>
      <Message type="outgoing">Is my order ready?</Message>
      <TypingIndicator style={{ marginBlockStart: 12 }}>
        {variant === 'typing' && 'Alex is typing…'}
        {variant === 'custom' && (
          <>
            <strong>Support</strong> is writing a reply…
          </>
        )}
      </TypingIndicator>
    </>
  );
}
