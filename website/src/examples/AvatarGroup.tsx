import { Avatar, AvatarGroup } from '@reglyph/chats';

export default function Team({
  variant = 'team',
}: {
  variant?: 'team' | 'overflow';
}) {
  const limit = variant === 'team' ? 3 : 2;

  return (
    <AvatarGroup limit={limit}>
      <Avatar name="Sam Reed" />
      <Avatar name="Alex Kim" />
      <Avatar name="Mia Lee" />
    </AvatarGroup>
  );
}
