import type { Attachment, Quote, RemoteMessage } from '../../types/index.js';
import { field, object, invalid, positiveInt, timestamp } from './fields.js';
import { attachment, type Source } from './attachment.js';

function quote(data: unknown): Quote {
  const item = object(data);
  const id = field(item.id);

  if (item.state === 'unavailable') {
    return { id, state: 'unavailable' };
  }
  if (item.state !== 'available') invalid();

  return {
    id,
    state: 'available',
    author: field(item.author),
    excerpt: field(item.excerpt),
  };
}

export function message(data: unknown, source: Source): RemoteMessage {
  const custom = source === 'custom';
  const row = object(data);

  if (custom && row.kind === 'system') {
    return {
      kind: 'system',
      id: field(row.id),
      seq: positiveInt(row.seq),
      version: positiveInt(row.version),
      body: field(row.body),
      createdAt: timestamp(row.createdAt),
    };
  }

  const clientId = row.clientId;
  const delivery = row.delivery;

  if (
    !(custom && delivery === undefined) &&
    delivery !== 'sent' &&
    delivery !== 'delivered' &&
    delivery !== 'seen'
  )
    invalid();

  const unavailable = row.unavailable;

  if (unavailable !== undefined && typeof unavailable !== 'boolean') invalid();

  const file = row.attachment;
  const files = row.attachments;
  let attachments: Attachment[] | undefined;

  if (!unavailable && files !== undefined) {
    if (file !== undefined || !Array.isArray(files) || !files.length) invalid();

    attachments = files.map((item) => attachment(item, source));

    if (new Set(attachments.map((item) => item.id)).size !== attachments.length)
      invalid();
  }

  const reference = row.replyTo;
  const body = unavailable ? '' : row.body;

  if (
    typeof body !== 'string' ||
    (!body.trim() && !unavailable && !file && !attachments)
  )
    invalid();

  return {
    id: field(row.id),
    clientId: clientId === undefined ? undefined : field(clientId),
    seq: positiveInt(row.seq),
    version: positiveInt(row.version),
    senderId: field(row.senderId),
    body,
    ...(unavailable && { unavailable }),
    ...(attachments && { attachments }),
    ...(!unavailable &&
      file !== undefined && { attachment: attachment(file, source) }),
    ...(!unavailable &&
      reference !== undefined && { replyTo: quote(reference) }),
    createdAt: timestamp(row.createdAt),
    delivery,
  };
}

export function messages(data: unknown, source: Source) {
  if (!Array.isArray(data)) invalid();

  return data.map((item) => message(item, source));
}
