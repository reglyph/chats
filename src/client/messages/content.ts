import type { Attachment, Quote, RemoteMessage } from '../../types/index.js';

export function filesOf(message: {
  attachment?: Attachment;
  attachments?: readonly Attachment[];
}) {
  return (
    message.attachments ?? (message.attachment ? [message.attachment] : [])
  );
}

export function quoteOf(record: RemoteMessage): Quote {
  const { id, senderId, body } = record;
  if (record.unavailable || !senderId) return { id, state: 'unavailable' };
  return {
    id,
    state: 'available',
    author: senderId,
    excerpt: Array.from(
      body.trim() ||
        filesOf(record)
          .map((file) => file.name)
          .join(', '),
    )
      .slice(0, 140)
      .join(''),
  };
}
