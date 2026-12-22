import { Avatar } from '@reglyph/chats';
import { type Contact } from '../../data/chatsData';

export function Portrait({ person }: { person: Contact }) {
  const index = person.photo;
  return (
    <Avatar
      name={person.name}
      decorative
      className="portrait"
      fallback={
        <>
          {person.name[0]}
          {index != null && (
            <span
              className="portrait-photo"
              style={{
                backgroundPosition:
                  (index % 3) * 50 + '% ' + Math.floor(index / 3) * 50 + '%',
              }}
            />
          )}
        </>
      }
    />
  );
}
