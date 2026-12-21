import type { AdapterError, InboxAdapter, SupportAdapter } from '../types.js';
import { filePolicy as demoPolicy } from '../../../examples/api/filePolicy.mjs';
import {
  attachment,
  dialogs,
  failure,
  field,
  filePolicy,
  message,
  messages,
  object,
} from './decode.js';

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
  nextUploadFailure?: () => boolean;
}

/** Create a separate adapter for each session. The tokens are synthetic demo data. */
export function createHttpAdapter({
  identity,
  nextFailure,
  nextUploadFailure,
  ...options
}: HttpOptions): InboxAdapter {
  return createAdapter({
    ...options,
    authorization: options.authorization ?? `Bearer demo-${identity}`,
    sendHeaders() {
      const fault = nextFailure?.();
      return {
        'X-Demo-Idempotent': String(options.idempotentSend ?? true),
        ...(fault && { 'X-Demo-Failure': fault }),
      };
    },
    uploadHeaders: () =>
      nextUploadFailure?.() ? { 'X-Demo-Failure': 'upload' } : undefined,
  });
}

/** Bootstrap from the site's session. Subsequent requests use only the issued token. */
export function createSupportAdapter(baseUrl: string): SupportAdapter {
  return createAdapter({ baseUrl, format: 'standard' });
}

function createAdapter({
  baseUrl,
  authorization,
  format,
  idempotentSend = true,
  sendHeaders,
  uploadHeaders,
}: Pick<
  HttpOptions,
  'baseUrl' | 'format' | 'idempotentSend' | 'authorization'
> & {
  sendHeaders?: () => Record<string, string>;
  uploadHeaders?: () => Record<string, string> | undefined;
}): InboxAdapter {
  const alternate = format === 'alternate';
  const base = baseUrl.replace(/\/$/, '') + (alternate ? '/alt' : '');
  const dialog = (id: string) => `/dialogs/${encodeURIComponent(id)}`;
  let token = '';
  let viewer = '';
  let generation = 0;

  async function transfer(
    path: string,
    signal: AbortSignal,
    init: RequestInit,
    binary = false,
  ) {
    const current = generation;
    let response: Response;
    let data: unknown;
    try {
      response = await fetch(base + path, {
        ...init,
        signal,
        credentials:
          path === '/session' && !authorization ? 'same-origin' : 'omit',
        redirect: 'error',
        headers: {
          ...(path === '/session'
            ? authorization && { Authorization: authorization }
            : { Authorization: `Bearer ${token}` }),
          ...init.headers,
        },
      });
      data =
        binary && response.ok ? await response.blob() : await response.json();
    } catch {
      signal.throwIfAborted();
      throw {
        scope: 'operation',
        code: 'REQUEST_FAILED',
        retryable: true,
      } satisfies AdapterError;
    }
    signal.throwIfAborted();
    if (current !== generation)
      throw new DOMException('Session replaced', 'AbortError');
    if (!response.ok) throw failure(object(data), alternate);
    return data;
  }

  async function request(
    path: string,
    signal: AbortSignal,
    body?: object,
    headers?: Record<string, string>,
  ) {
    const form = body instanceof FormData;
    const result = await transfer(path, signal, {
      method: body ? 'POST' : 'GET',
      headers: {
        ...(body && !form && { 'Content-Type': 'application/json' }),
        ...headers,
      },
      body: form ? body : JSON.stringify(body),
    });
    return object(result);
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
      const policy = filePolicy(
        alternate ? data.limits : data.filePolicy,
        alternate,
      );
      token = field(data.token);
      viewer = viewerId;
      return { viewerId, dialogId, filePolicy: policy };
    },

    async dialogs({ signal }) {
      const data = await request('/dialogs', signal);
      return dialogs(alternate ? data.threads : data.items, alternate);
    },

    async history({ dialogId, before, limit, signal }) {
      const query = new URLSearchParams({ limit: String(limit) });
      if (before !== undefined) query.set('before', before);
      const data = await request(
        `${dialog(dialogId)}/messages?${query}`,
        signal,
      );
      const previous = alternate ? data.previous : data.before;
      const items = messages(alternate ? data.rows : data.items, format);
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
        items: messages(alternate ? data.updates : data.items, format),
        after: field(alternate ? data.next : data.after),
      };
    },

    async send({
      dialogId,
      clientId,
      text,
      files,
      attachmentId,
      attachmentIds,
      replyToId,
      signal,
    }) {
      if (files?.length) {
        throw {
          scope: 'operation',
          code: 'UPLOAD_REQUIRED',
          retryable: false,
          rejected: true,
        } satisfies AdapterError;
      }
      const data = await request(
        `${dialog(dialogId)}/messages`,
        signal,
        alternate
          ? {
              request_id: clientId,
              content: text,
              asset_key: attachmentId,
              asset_keys: attachmentIds,
              reference_key: replyToId,
            }
          : { clientId, text, attachmentId, attachmentIds, replyToId },
        sendHeaders?.(),
      );
      const saved = message(alternate ? data.record : data, format);
      const expected = attachmentIds ?? (attachmentId ? [attachmentId] : []);
      const confirmed =
        saved.attachments ?? (saved.attachment ? [saved.attachment] : []);
      if (
        saved.clientId !== clientId ||
        saved.senderId !== viewer ||
        (!saved.unavailable &&
          (confirmed.length !== expected.length ||
            confirmed.some((file, index) => file.id !== expected[index]) ||
            saved.replyTo?.id !== replyToId))
      ) {
        throw {
          scope: 'operation',
          code: 'INVALID_CONFIRMATION',
          retryable: true,
        } satisfies AdapterError;
      }
      return saved;
    },

    async upload(file, { dialogId, signal }) {
      const form = new FormData();
      form.append(alternate ? 'asset' : 'file', file);
      const data = await request(
        `${dialog(dialogId)}/attachments`,
        signal,
        form,
        uploadHeaders?.(),
      );
      return attachment(alternate ? data.asset : data, format);
    },

    async download({ dialogId, attachmentId, signal }) {
      const blob = await transfer(
        `${dialog(dialogId)}/attachments/${encodeURIComponent(attachmentId)}`,
        signal,
        { method: 'GET' },
        true,
      );
      if (
        !(blob instanceof Blob) ||
        !blob.size ||
        !demoPolicy.accept.includes(blob.type)
      ) {
        throw {
          scope: 'resource',
          code: 'ATTACHMENT_UNAVAILABLE',
          retryable: false,
        } satisfies AdapterError;
      }
      return blob;
    },

    async deleteMessage({ dialogId, messageId, signal }) {
      await transfer(
        `${dialog(dialogId)}/messages/${encodeURIComponent(messageId)}`,
        signal,
        { method: 'DELETE' },
      );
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
