import { Icon } from '../../../../components/Icon/Icon';

export function Receipt({ seen }: { seen: boolean }) {
  return (
    <span
      className="chat-receipt"
      role="img"
      aria-label={seen ? 'Seen' : 'Saved locally'}
    >
      <Icon name={seen ? 'checks' : 'check'} />
    </span>
  );
}
