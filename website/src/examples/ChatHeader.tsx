import { Avatar, ChatHeader } from '@reglyph/chats';

type Variant = 'default' | 'minimal' | 'narrow';

export default function Contact({
  variant = 'default',
}: {
  variant?: Variant;
}) {
  const name =
    variant === 'narrow' ? 'Alexandra Rivera-Kensington' : 'Taylor Reed';
  return (
    <ChatHeader
      heading={name}
      subtitle={variant === 'minimal' ? null : 'Support'}
      avatar={variant !== 'minimal' && <Avatar decorative name={name} />}
      style={{ maxWidth: variant === 'narrow' ? 240 : undefined }}
    />
  );
}
