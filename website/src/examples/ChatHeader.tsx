import { Avatar, ChatHeader } from '@reglyph/chats';

type Variant = 'default' | 'minimal' | 'narrow';

export default function Contact({
  variant = 'default',
}: {
  variant?: Variant;
}) {
  const name =
    variant === 'narrow' ? 'Alexandra Rivera-Kensington' : 'Taylor Reed';
  const minimal = variant === 'minimal';
  const subtitle = minimal ? null : 'Support';
  const maxWidth = variant === 'narrow' ? 240 : undefined;

  return (
    <ChatHeader
      heading={name}
      subtitle={subtitle}
      avatar={!minimal && <Avatar decorative name={name} />}
      style={{ maxWidth }}
    />
  );
}
