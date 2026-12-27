import { Avatar } from '@reglyph/chats';
import { type Contact } from '../../data/chatsData';

export function Portrait({ person }: { person: Contact }) {
  const index = person.photo;
  const backgroundPosition =
    index == null
      ? undefined
      : (index % 3) * 50 + '% ' + Math.floor(index / 3) * 50 + '%';
  return (
    <Avatar
      name={person.name}
      decorative
      className="portrait"
      fallback={
        <>
          {person.name[0]}
          {index != null && (
            <span className="portrait-photo" style={{ backgroundPosition }} />
          )}
        </>
      }
    />
  );
}
