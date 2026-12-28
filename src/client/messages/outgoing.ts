import type { ChatMessage, SendPayload } from '../../types/index.js';
import type { Row } from '../types/row.js';

export function outgoing(
  payload: SendPayload,
  content: Pick<ChatMessage, 'attachment' | 'attachments' | 'replyTo'> = {},
): Row {
  const clientId = crypto.randomUUID();

  return {
    message: {
      id: 'local-' + clientId,
      type: 'outgoing',
      text: payload.text,
      createdAt: new Date().toISOString(),
      delivery: 'sending',
      ...content,
    },
    request: {
      ...payload,
      ...(payload.attachmentIds && {
        attachmentIds: [...payload.attachmentIds],
      }),
      clientId,
    },
  };
}
