import { messageList } from '../../message-list/message-list.js';
import type { ChatMessage } from '../../types/common.js';
import type { Renderers } from '../../types/renderers.js';

interface UpdatesProps {
  incoming: readonly ChatMessage[];
  hidden?: boolean;
  unread: boolean;
  jump: () => void;
  labels: Renderers['labels'];
}

export function HistoryUpdates({
  incoming,
  hidden,
  unread,
  jump,
  labels,
}: UpdatesProps) {
  return (
    <>
      {unread && !hidden && (
        <div className={messageList('shortcut')}>
          <button type="button" onClick={jump}>
            {labels.jump}
          </button>
        </div>
      )}
      <div
        hidden={hidden}
        aria-live="polite"
        aria-relevant="additions"
        style={{
          position: 'absolute',
          width: 1,
          height: 1,
          overflow: 'hidden',
          clipPath: 'inset(50%)',
        }}
      >
        {incoming.map((message) => (
          <span key={message.id}>
            {!message.unavailable &&
              message.author?.name &&
              `${message.author.name}: `}
            {message.unavailable
              ? labels.messageUnavailable
              : message.text ||
                message.attachments?.map((file) => file.name).join(', ') ||
                message.attachment?.name}
          </span>
        ))}
      </div>
    </>
  );
}
