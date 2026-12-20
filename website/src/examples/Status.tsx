import { Status, type PresenceStatus } from '@reglyph/chats';

export default function Presence({
  variant = 'online',
}: {
  variant?: PresenceStatus;
}) {
  return <Status status={variant} />;
}
