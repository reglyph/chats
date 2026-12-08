import type { AdapterError, SupportAdapter } from '../types.js';
import { failure, field, message, messages, object } from './decode.js';

export type Identity = 'visitor' | 'agent' | 'guest';
export type Format = 'standard' | 'alternate';
export type SendFailure = 'reject' | 'drop';

export interface HttpOptions {
  baseUrl: string;
  identity: Identity;
  /** Override the synthetic bearer header when connecting a host session. */
  authorization?: string;
  format: Format;
  idempotentSend?: boolean;
  nextFailure?: () => SendFailure | undefined;
}

/** Create a separate adapter for each session. The tokens are synthetic demo data. */
export function createHttpAdapter({
  baseUrl,
  identity,
  authorization = `Bearer demo-${identity}`,
  format,
  idempotentSend = true,
  nextFailure,
}: HttpOptions): SupportAdapter {
  const alternate = format === 'alternate';
  const base = baseUrl.replace(/\/$/, '') + (alternate ? '/alt' : '');
  const dialog = (id: string) => `/dialogs/${encodeURIComponent(id)}`;
  let token = '';
  let viewer = '';
  let generation = 0;

  async function request(
    path: string,
    signal: AbortSignal,
    body?: object,
    headers?: Record<string, string>,
  ) {
    let response: Response;
    let data: unknown;
    try {
      response = await fetch(base + path, {
        signal,
        credentials: 'omit',
        redirect: 'error',
        method: body ? 'POST' : 'GET',
        headers: {
          Authorization:
            path === '/session' ? authorization : `Bearer ${token}`,
          ...(body && { 'Content-Type': 'application/json' }),
          ...headers,
        },
        body: JSON.stringify(body),
      });
      data = await response.json();
    } catch {
      signal.throwIfAborted();
      throw {
        scope: 'operation',
        code: 'REQUEST_FAILED',
        retryable: true,
      } satisfies AdapterError;
    }
    signal.throwIfAborted();
    const result = object(data);
    if (!response.ok) throw failure(result, alternate);
    return result;
  }

  return {
    idempotentSend,

    async openSession({ widgetId, signal }) {
      const current = ++generation;
      token = '';
      const data = await request('/session', signal, { widgetId });
      if (current !== generation)
        throw new DOMException('Session replaced', 'AbortError');
      const viewerId = field(alternate ? data.user : data.viewerId);
      const dialogId = field(alternate ? data.thread : data.dialogId);
      token = field(data.token);
      viewer = viewerId;
      return { viewerId, dialogId };
    },

    async history({ dialogId, before, limit, signal }) {
      const query = new URLSearchParams({ limit: String(limit) });
      if (before !== undefined) query.set('before', before);
      const data = await request(
        `${dialog(dialogId)}/messages?${query}`,
        signal,
      );
      const previous = alternate ? data.previous : data.before;
      const items = messages(alternate ? data.rows : data.items, alternate);
      return {
        items: items.sort((a, b) => a.seq - b.seq),
        before: previous === null ? null : field(previous),
        after: field(alternate ? data.watermark : data.after),
      };
    },

    async changes({ dialogId, after, signal }) {
      const query = new URLSearchParams({ after });
      const data = await request(`${dialog(dialogId)}/events?${query}`, signal);
      return {
        items: messages(alternate ? data.updates : data.items, alternate),
        after: field(alternate ? data.next : data.after),
      };
    },

    async send({ dialogId, clientId, text, signal }) {
      const fault = nextFailure?.();
      const data = await request(
        `${dialog(dialogId)}/messages`,
        signal,
        alternate
          ? { request_id: clientId, content: text }
          : { clientId, text },
        {
          'X-Demo-Idempotent': String(idempotentSend),
          ...(fault && { 'X-Demo-Failure': fault }),
        },
      );
      const saved = message(alternate ? data.record : data, alternate);
      if (saved.clientId !== clientId || saved.senderId !== viewer) {
        throw {
          scope: 'operation',
          code: 'INVALID_CONFIRMATION',
          retryable: true,
        } satisfies AdapterError;
      }
      return saved;
    },

    async read({ dialogId, messageId, signal }) {
      await request(
        `${dialog(dialogId)}/read`,
        signal,
        alternate ? { message_id: messageId } : { messageId },
      );
    },

    dispose() {
      generation++;
      token = '';
      viewer = '';
    },
  };
}
