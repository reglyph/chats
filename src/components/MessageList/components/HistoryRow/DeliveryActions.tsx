import { messageList } from '../../message-list/message-list.js';
import type { ChatMessage } from '../../types/common.js';
import type { Renderers } from '../../types/renderers.js';

interface Props {
  message: ChatMessage;
  options: Renderers;
}

export function DeliveryActions({ message, options }: Props) {
  const { id, delivery } = message;
  const { labels, onRetry, onCheckHistory } = options;
  const canRetry =
    (delivery === 'failed' && message.retryable !== false) ||
    (delivery === 'unknown' && message.retryable === true);

  return (
    <>
      {canRetry && onRetry && (
        <button
          type="button"
          className={messageList('action')}
          onClick={() => onRetry(id)}
        >
          {labels.retry}
        </button>
      )}
      {delivery === 'unknown' && onCheckHistory && (
        <button
          type="button"
          className={messageList('action')}
          onClick={() => onCheckHistory(id)}
        >
          {labels.check}
        </button>
      )}
    </>
  );
}
