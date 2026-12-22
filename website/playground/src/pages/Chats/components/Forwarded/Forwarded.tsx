import { type Entry } from '../../data/chatsData';

export function Forwarded({
  parts,
}: {
  parts: NonNullable<Entry['forwarded']>;
}) {
  return (
    <div className="shared">
      <small>Forwarded {parts.length > 1 ? 'messages' : 'message'}</small>
      <div>
        {parts.map(({ name, lines }, i) => (
          <div className="shared-group" key={i}>
            <strong>{name}</strong>
            {lines.map((text, j) => (
              <div key={j}>{text}</div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
