import type { AdapterError } from '../../types/index.js';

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

export function positiveInt(value: unknown): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value <= 0)
    invalid();

  return value;
}

export function timestamp(value: unknown): string {
  const time = new Date(field(value));

  if (!Number.isFinite(time.getTime())) invalid();

  return time.toISOString();
}

export function failure(data: Record<string, unknown>): AdapterError {
  const error = data;
  const scope = error.scope;
  const code = field(error.code);
  const retryable = error.retryable;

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
