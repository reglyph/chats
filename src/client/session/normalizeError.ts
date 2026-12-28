import type { AdapterError } from '../../types/index.js';

export function normalize(error: unknown): AdapterError {
  if (error && typeof error === 'object') {
    const { scope, code, retryable, rejected } = error as Partial<AdapterError>;

    if (
      (scope === 'session' ||
        scope === 'dialog' ||
        scope === 'operation' ||
        scope === 'resource') &&
      typeof code === 'string' &&
      typeof retryable === 'boolean'
    ) {
      // Snapshot each failure, even when an adapter reuses its error object.
      return {
        scope,
        code,
        retryable,
        ...(typeof rejected === 'boolean' && { rejected }),
      };
    }
  }

  return { scope: 'operation', code: 'unavailable', retryable: true };
}
