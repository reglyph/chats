import { ChatClient } from '../ChatClient.js';
import type { RemoteMessage, SupportAdapter } from '../types/index.js';

export function record(
  seq: number,
  patch: Partial<RemoteMessage> = {},
): RemoteMessage {
  return {
    id: 'm-' + seq,
    seq,
    body: 'Hello',
    version: 1,
    createdAt: '2026-03-01T12:00:00Z',
    senderId: 'visitor',
    ...patch,
  } as RemoteMessage;
}

export function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });

  return { promise, resolve, reject };
}

export const empty = { items: [], before: null, after: 'initial' };

export function setup(overrides: Partial<SupportAdapter> = {}) {
  const adapter: SupportAdapter = {
    idempotentSend: true,
    openSession: async () => ({ viewerId: 'visitor', dialogId: 'a' }),
    history: async () => empty,
    changes: async () => empty,
    send: async ({ clientId, text }) => record(1, { clientId, body: text }),
    ...overrides,
  };

  return new ChatClient(adapter, 'shop');
}
