import type { Attachment, FilePolicy, Quote } from '@reglyph/chats';
import type { AdapterError, DialogSummary, RemoteMessage } from '../types.js';

export function invalid(): never {
  throw {
    scope: 'operation',
    code: 'INVALID_RESPONSE',
    retryable: true,
  } satisfies AdapterError;
}

export function object(data: unknown): Record<string, unknown> {
  if (!data || typeof data !== 'object' || Array.isArray(data)) invalid();
  return data as Record<string, unknown>;
}

export function field(value: unknown): string {
  if (typeof value !== 'string' || !value) invalid();
  return value;
}

function positiveInt(value: unknown): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value <= 0)
    invalid();
  return value;
}

function timestamp(value: unknown, alternate: boolean): string {
  const time = new Date(alternate ? positiveInt(value) : field(value));
  if (!Number.isFinite(time.getTime())) invalid();
  return time.toISOString();
}

export function dialogs(data: unknown, alternate: boolean): DialogSummary[] {
  if (!Array.isArray(data)) invalid();
  const ids = new Set<string>();
  return data.map((item) => {
    const row = object(item);
    const id = field(alternate ? row.thread : row.id);
    if (ids.has(id)) invalid();
    ids.add(id);
    const status = alternate ? row.presence : row.status;
    if (
      status !== undefined &&
      status !== 'online' &&
      status !== 'offline' &&
      status !== 'dnd'
    )
      invalid();
    const unread = alternate ? row.unread : row.unreadCount;
    const preview = alternate ? row.snippet : row.preview;
    const updatedAt = alternate ? row.timestamp : row.updatedAt;
    return {
      id,
      title: field(alternate ? row.label : row.title),
      status,
      unreadCount: unread === 0 ? 0 : positiveInt(unread),
      preview: preview === undefined ? undefined : field(preview),
      updatedAt:
        updatedAt === undefined ? undefined : timestamp(updatedAt, alternate),
    };
  });
}

export function filePolicy(
  data: unknown,
  alternate: boolean,
): FilePolicy | undefined {
  if (data === undefined) return;
  const policy = object(data);
  const types = alternate ? policy.types : policy.accept;
  const count = alternate ? policy.count : policy.maxFiles;
  if (!Array.isArray(types) || !types.length) invalid();
  return {
    accept: types.map(field),
    maxBytes: positiveInt(alternate ? policy.bytes : policy.maxBytes),
    ...(count !== undefined && { maxFiles: positiveInt(count) }),
  };
}

type Source = 'standard' | 'alternate' | 'custom';

export function attachment(data: unknown, source: Source): Attachment {
  const alternate = source === 'alternate';
  const custom = source === 'custom';
  const item = object(data);
  const kind = alternate ? item.category : item.kind;
  if (kind !== 'image' && kind !== 'file') invalid();
  // HTTP responses cannot provide links. Only a host adapter can supply a URL,
  // still subject to the UI's scheme and origin checks.
  return {
    id: field(alternate ? item.key : item.id),
    kind,
    name: field(alternate ? item.label : item.name),
    size: positiveInt(alternate ? item.bytes : item.size),
    ...(custom && item.url !== undefined && { url: field(item.url) }),
    ...(custom && item.alt !== undefined && { alt: field(item.alt) }),
  };
}

function quote(data: unknown, alternate: boolean): Quote {
  const item = object(data);
  const id = field(alternate ? item.key : item.id);
  if (alternate ? item.hidden === true : item.state === 'unavailable') {
    return { id, state: 'unavailable' };
  }
  if (alternate ? item.hidden !== false : item.state !== 'available') invalid();
  return {
    id,
    state: 'available',
    author: field(alternate ? item.label : item.author),
    excerpt: field(alternate ? item.snippet : item.excerpt),
  };
}

export function message(data: unknown, source: Source): RemoteMessage {
  const alternate = source === 'alternate';
  const custom = source === 'custom';
  const row = object(data);
  if (custom && row.kind === 'system') {
    return {
      kind: 'system',
      id: field(row.id),
      seq: positiveInt(row.seq),
      version: positiveInt(row.version),
      body: field(row.body),
      createdAt: timestamp(row.createdAt, false),
    };
  }
  const clientId = alternate ? row.request_id : row.clientId;
  const delivery = alternate
    ? ['sent', 'delivered', 'seen'][positiveInt(row.receipt) - 1]
    : row.delivery;
  if (
    !(custom && delivery === undefined) &&
    delivery !== 'sent' &&
    delivery !== 'delivered' &&
    delivery !== 'seen'
  )
    invalid();
  const unavailable = alternate ? row.deleted : row.unavailable;
  if (unavailable !== undefined && typeof unavailable !== 'boolean') invalid();
  const file = alternate ? row.asset : row.attachment;
  const files = alternate ? row.assets : row.attachments;
  let attachments: Attachment[] | undefined;
  if (!unavailable && files !== undefined) {
    if (file !== undefined || !Array.isArray(files) || !files.length) invalid();
    attachments = files.map((item) => attachment(item, source));
    if (new Set(attachments.map((item) => item.id)).size !== attachments.length)
      invalid();
  }
  const reference = alternate ? row.reference : row.replyTo;
  const body = unavailable ? '' : alternate ? row.content : row.body;
  if (
    typeof body !== 'string' ||
    (!body.trim() && !unavailable && !file && !attachments)
  )
    invalid();
  return {
    id: field(alternate ? row.message_id : row.id),
    clientId: clientId === undefined ? undefined : field(clientId),
    seq: positiveInt(alternate ? row.position : row.seq),
    version: positiveInt(alternate ? row.revision : row.version),
    senderId: field(alternate ? row.author : row.senderId),
    body,
    ...(unavailable && { unavailable }),
    ...(attachments && { attachments }),
    ...(!unavailable &&
      file !== undefined && { attachment: attachment(file, source) }),
    ...(!unavailable &&
      reference !== undefined && { replyTo: quote(reference, alternate) }),
    createdAt: timestamp(alternate ? row.timestamp : row.createdAt, alternate),
    delivery,
  };
}

export function messages(data: unknown, source: Source) {
  if (!Array.isArray(data)) invalid();
  return data.map((item) => message(item, source));
}

export function failure(
  data: Record<string, unknown>,
  alternate: boolean,
): AdapterError {
  const error = alternate ? object(data.error) : data;
  const scope = alternate ? error.target : error.scope;
  const code = field(alternate ? error.reason : error.code);
  const retryable = alternate ? error.temporary : error.retryable;
  if (
    (scope !== 'session' &&
      scope !== 'dialog' &&
      scope !== 'operation' &&
      scope !== 'resource') ||
    typeof retryable !== 'boolean' ||
    !/^[A-Z_]{1,48}$/.test(code)
  )
    invalid();
  return { scope, code, retryable, rejected: error.rejected === true };
}
