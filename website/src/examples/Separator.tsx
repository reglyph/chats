import { Separator } from '@reglyph/chats';

type Variant = 'unread' | 'date' | 'narrow';

export default function Boundary({
  variant = 'unread',
}: {
  variant?: Variant;
}) {
  const style =
    variant === 'narrow' ? { maxWidth: 120, margin: 'auto' } : undefined;
  const label =
    variant === 'unread' ? (
      'New messages'
    ) : (
      <time dateTime="2026-01-03">Saturday, January 3</time>
    );

  return <Separator style={style}>{label}</Separator>;
}
