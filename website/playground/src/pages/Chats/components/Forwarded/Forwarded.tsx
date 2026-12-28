import { type Entry } from '../../data/chatsData';

type Parts = NonNullable<Entry['forwarded']>;

export function Forwarded({ parts }: { parts: Parts }) {
  const label = parts.length > 1 ? 'Forwarded messages' : 'Forwarded message';
  const groups = parts.map(renderGroup);

  return (
    <div className="shared">
      <small>{label}</small>
      <div>{groups}</div>
    </div>
  );
}

function renderGroup({ name, lines }: Parts[number], index: number) {
  const messages = lines.map(renderLine);
  return (
    <div className="shared-group" key={index}>
      <strong>{name}</strong>
      {messages}
    </div>
  );
}

function renderLine(text: string, index: number) {
  return <div key={index}>{text}</div>;
}
