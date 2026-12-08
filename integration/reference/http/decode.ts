import type { AdapterError, RemoteMessage } from '../types.js';

function invalid(): never {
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

export function message(data: unknown, alternate: boolean): RemoteMessage {
  const row = object(data);
  const clientId = alternate ? row.request_id : row.clientId;
  const time = new Date(
    alternate ? positiveInt(row.timestamp) : field(row.createdAt),
  );
  if (!Number.isFinite(time.getTime())) invalid();
  const delivery = alternate
    ? ['sent', 'delivered', 'seen'][positiveInt(row.receipt) - 1]
    : row.delivery;
  if (delivery !== 'sent' && delivery !== 'delivered' && delivery !== 'seen')
    invalid();
  return {
    id: field(alternate ? row.message_id : row.id),
    clientId: clientId === undefined ? undefined : field(clientId),
    seq: positiveInt(alternate ? row.position : row.seq),
    version: positiveInt(alternate ? row.revision : row.version),
    senderId: field(alternate ? row.author : row.senderId),
    body: field(alternate ? row.content : row.body),
    createdAt: time.toISOString(),
    delivery,
  };
}

export function messages(data: unknown, alternate: boolean) {
  if (!Array.isArray(data)) invalid();
  return data.map((item) => message(item, alternate));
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
