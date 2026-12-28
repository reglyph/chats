import type { SupportAdapter, AdapterError } from '../../types/index.js';
import {
  attachment,
  field,
  filePolicy,
  message,
  messages,
} from '../decoders/index.js';
import { downloadTypes } from './constants/downloadTypes.js';
import { createTransport } from './lib/transport.js';

/** Bootstrap from the site's session. Subsequent requests use only the issued token. */
export function createSupportAdapter(baseUrl: string): SupportAdapter {
  const base = baseUrl.replace(/\/$/, '');
  const dialog = (id: string) => `/dialogs/${encodeURIComponent(id)}`;
  const session = { token: '', generation: 0 };
  let viewer = '';

  const { transfer, request } = createTransport(base, session);

  return {
    idempotentSend: true,

    async openSession({ widgetId, signal }) {
      const current = ++session.generation;

      session.token = '';
      const data = await request('/session', signal, { widgetId });

      if (current !== session.generation)
        throw new DOMException('Session replaced', 'AbortError');

      const viewerId = field(data.viewerId);
      const dialogId = field(data.dialogId);
      const policy = filePolicy(data.filePolicy);

      session.token = field(data.token);
      viewer = viewerId;

      return { viewerId, dialogId, filePolicy: policy };
    },

    async history({ dialogId, before, limit, signal }) {
      const query = new URLSearchParams({ limit: String(limit) });

      if (before !== undefined) query.set('before', before);

      const data = await request(
        `${dialog(dialogId)}/messages?${query}`,
        signal,
      );
      const previous = data.before;
      const items = messages(data.items, 'standard');

      return {
        items: items.sort((a, b) => a.seq - b.seq),
        before: previous === null ? null : field(previous),
        after: field(data.after),
      };
    },

    async changes({ dialogId, after, signal }) {
      const query = new URLSearchParams({ after });
      const data = await request(`${dialog(dialogId)}/events?${query}`, signal);

      return {
        items: messages(data.items, 'standard'),
        after: field(data.after),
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

      const data = await request(`${dialog(dialogId)}/messages`, signal, {
        clientId,
        text,
        attachmentId,
        attachmentIds,
        replyToId,
      });
      const saved = message(data, 'standard');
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

      form.append('file', file);
      const data = await request(
        `${dialog(dialogId)}/attachments`,
        signal,
        form,
      );

      return attachment(data, 'standard');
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
        !downloadTypes.has(blob.type.split(';', 1)[0].trim().toLowerCase())
      ) {
        throw {
          scope: 'resource',
          code: 'ATTACHMENT_UNAVAILABLE',
          retryable: false,
        } satisfies AdapterError;
      }

      return blob;
    },

    async read({ dialogId, messageId, signal }) {
      await request(`${dialog(dialogId)}/read`, signal, { messageId });
    },

    dispose() {
      session.generation++;
      session.token = '';
      viewer = '';
    },
  };
}
