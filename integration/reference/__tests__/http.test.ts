// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { startApi } from '../../../examples/api/server.mjs';
import {
  createHttpAdapter,
  type HttpOptions,
  type Identity,
} from '../http/index.js';

let server: Awaited<ReturnType<typeof startApi>>;
let baseUrl: string;
const { signal } = new AbortController();
const a = { signal, dialogId: 'a' };
const b = { signal, dialogId: 'b' };
const maxBytes = 10 * 1024 * 1024;
const note = new File(['Order #42'], 'note.txt', { type: 'text/plain' });
const pixel = new File(
  [
    Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVR4AWMAAQAABQABNtCI3QAAAABJRU5ErkJggg==',
      'base64',
    ),
  ],
  'pixel.png',
  { type: 'image/png' },
);

beforeAll(async () => {
  server = await startApi(0);
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('Expected TCP');
  baseUrl = `http://127.0.0.1:${address.port}`;
});

afterAll(() => new Promise<void>((resolve) => server.close(() => resolve())));

describe.each(['standard', 'alternate'] as const)(
  '%s HTTP adapter',
  (format) => {
    async function connect(
      identity: Identity,
      room: string,
      options?: Partial<HttpOptions>,
    ) {
      const adapter = createHttpAdapter({
        baseUrl,
        identity,
        format,
        ...options,
      });
      const session = await adapter.openSession({
        widgetId: room + '-' + format,
        signal,
      });
      expect(session).toEqual({
        viewerId: identity,
        dialogId: identity === 'guest' ? 'b' : 'a',
        filePolicy: {
          accept: expect.arrayContaining([
            'image/png',
            'image/jpeg',
            'text/plain',
            'image/webp',
            'application/pdf',
            'application/zip',
          ]),
          maxFiles: 10,
          maxBytes,
        },
      });
      return adapter;
    }

    it('lists only accessible dialogs without advancing delivery or read receipts', async () => {
      const visitor = await connect('visitor', 'inbox');
      const guest = await connect('guest', 'inbox');
      const agent = await connect('agent', 'inbox');
      const other = await connect('agent', 'separate-inbox');
      const initial = await agent.dialogs({ signal });
      expect(initial).toEqual([
        {
          id: 'a',
          title: 'Alex Morgan',
          status: 'online',
          preview: expect.stringContaining('#2481'),
          updatedAt: expect.any(String),
          unreadCount: 0,
        },
        { id: 'b', title: 'Guest', status: 'offline', unreadCount: 0 },
      ]);

      const first = await guest.send({ ...b, clientId: '1', text: 'Hello' });
      const last = await guest.send({ ...b, clientId: '2', text: '  Help  ' });
      expect(await agent.dialogs({ signal })).toEqual([
        initial[0],
        {
          ...initial[1],
          preview: 'Help',
          updatedAt: last.createdAt,
          unreadCount: 2,
        },
      ]);
      expect(await other.dialogs({ signal })).toEqual(initial);
      expect(await visitor.dialogs({ signal })).toEqual([
        { ...initial[0], title: 'Mia Chen' },
      ]);
      expect(await guest.dialogs({ signal })).toEqual([
        {
          id: 'b',
          title: 'Mia Chen',
          status: 'online',
          preview: 'Help',
          updatedAt: last.createdAt,
          unreadCount: 0,
        },
      ]);
      expect((await guest.changes({ ...b, after: '0' })).items).toEqual([
        first,
        last,
      ]);
      await agent.history({ ...b, limit: 30 });
      expect((await agent.dialogs({ signal }))[1].unreadCount).toBe(2);
      await agent.read!({ ...b, messageId: first.id });
      expect((await agent.dialogs({ signal }))[1].unreadCount).toBe(1);
      await agent.read!({ ...b, messageId: last.id });
      expect((await agent.dialogs({ signal }))[1].unreadCount).toBe(0);
    });

    it('discards an in-flight list when the viewer session ends', async () => {
      const agent = await connect('agent', 'inbox-session');
      const pending = agent.dialogs({ signal });
      agent.dispose!();
      await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
      await expect(agent.dialogs({ signal })).rejects.toMatchObject({
        scope: 'session',
      });
    });

    it('bounds previews and removes the last file name and unread count on deletion', async () => {
      const guest = await connect('guest', 'previews');
      const agent = await connect('agent', 'previews');
      const preview = '📦'.repeat(140);
      await guest.send({ ...b, clientId: '1', text: preview + 'more' });
      expect((await agent.dialogs({ signal }))[1].preview).toBe(preview);
      const file = await guest.upload!(note, b);
      const sent = await guest.send({
        ...b,
        clientId: '2',
        text: '',
        attachmentId: file.id,
      });
      expect((await agent.dialogs({ signal }))[1]).toMatchObject({
        preview: 'note.txt',
        unreadCount: 2,
      });
      await guest.deleteMessage!({ ...b, messageId: sent.id });
      expect((await agent.dialogs({ signal }))[1]).toMatchObject({
        preview: 'Message unavailable',
        unreadCount: 1,
      });
    });

    it('covers the snapshot-to-poll gap and confirms delivery and read independently', async () => {
      const visitor = await connect('visitor', 'gap');
      const agent = await connect('agent', 'gap');
      const page = await agent.history({ ...a, limit: 30 });
      expect(page.items.map((row) => row.seq)).toEqual(
        Array.from({ length: 30 }, (_, i) => i + 61),
      );
      const sent = await visitor.send({
        ...a,
        clientId: 'first',
        text: ' first ',
      });
      expect(sent).toMatchObject({
        clientId: 'first',
        body: ' first ',
        seq: 91,
        version: 1,
        delivery: 'sent',
      });
      const older = await agent.history({
        ...a,
        before: page.before!,
        limit: 30,
      });
      expect(older.items[29].seq).toBe(60);
      expect(older.items[29].senderId).toBe(page.items[0].senderId);
      const oldest = await agent.history({
        ...a,
        before: older.before!,
        limit: 30,
      });
      expect(oldest.before).toBeNull();
      expect(oldest.items[0].seq).toBe(1);
      const changes = await agent.changes({ ...a, after: page.after });
      expect(changes.items).toContainEqual(sent);
      expect(changes.items[changes.items.length - 1]).toMatchObject({
        id: sent.id,
        delivery: 'delivered',
        version: 2,
      });
      await agent.read!({ ...a, messageId: sent.id });
      await agent.read!({ ...a, messageId: 'm-90' });
      const receipt = await visitor.changes({ ...a, after: changes.after });
      expect(receipt.items).toEqual([
        { ...sent, delivery: 'seen', version: 3 },
      ]);
      expect(
        (await agent.changes({ ...a, after: receipt.after })).items,
      ).toEqual([]);
    });

    it('distinguishes rejection from loss after writing and deduplicates concurrent retries', async () => {
      const nextFailure = vi
        .fn()
        .mockReturnValueOnce('reject')
        .mockReturnValueOnce('drop');
      const guest = await connect('guest', 'retry', { nextFailure });
      const request = { ...b, clientId: 'same', text: 'Help' };
      await expect(guest.send(request)).rejects.toMatchObject({
        scope: 'operation',
        retryable: true,
        rejected: true,
      });
      expect((await guest.history({ ...b, limit: 30 })).items).toEqual([]);
      await expect(guest.send(request)).rejects.toEqual({
        scope: 'operation',
        code: 'REQUEST_FAILED',
        retryable: true,
      });
      const [first, second] = await Promise.all([
        guest.send(request),
        guest.send(request),
      ]);
      expect(second).toEqual(first);
      await expect(
        guest.send({ ...request, text: 'Changed' }),
      ).rejects.toMatchObject({
        code: 'KEY_CONFLICT',
        retryable: false,
      });
      const next = await guest.send({ ...request, clientId: 'next' });
      expect((await guest.history({ ...b, limit: 30 })).items).toEqual([
        first,
        next,
      ]);
      const agent = await connect('agent', 'retry');
      const reply = await agent.send(request);
      expect(reply.seq).toBe(3);
      expect((await agent.send({ ...request, ...a })).seq).toBe(91);
    });

    it('can simulate a backend without key enforcement', async () => {
      const guest = await connect('guest', 'unsafe', { idempotentSend: false });
      const payload = { ...b, clientId: '1', text: 'Same request' };
      const first = await guest.send(payload);
      const second = await guest.send(payload);
      expect(second.id).not.toEqual(first.id);
    });

    it('retries an upload separately and confirms one file-only message after a lost response', async () => {
      const visitor = await connect('visitor', 'files', {
        nextUploadFailure: vi.fn().mockReturnValueOnce(true),
        nextFailure: vi.fn().mockReturnValueOnce('drop'),
      });
      const agent = await connect('agent', 'files', {
        format: format === 'standard' ? 'alternate' : 'standard',
      });
      await expect(visitor.upload!(pixel, a)).rejects.toMatchObject({
        code: 'UPLOAD_REJECTED',
        scope: 'operation',
        retryable: true,
        rejected: true,
      });
      const file = await visitor.upload!(pixel, a);
      expect(file).toEqual({
        id: expect.any(String),
        kind: 'image',
        name: pixel.name,
        size: pixel.size,
      });
      const input = { ...a, attachmentId: file.id };
      await expect(agent.download!(input)).rejects.toMatchObject({
        code: 'ATTACHMENT_UNAVAILABLE',
        scope: 'resource',
      });
      const request = {
        ...input,
        clientId: 'picture',
        text: '',
        replyToId: 'm-1',
      };
      await expect(agent.send(request)).rejects.toMatchObject({
        code: 'ATTACHMENT_UNAVAILABLE',
      });
      await expect(visitor.send(request)).rejects.toMatchObject({
        code: 'REQUEST_FAILED',
      });
      const sent = await visitor.send(request);
      expect(sent).toMatchObject({
        body: '',
        attachment: file,
        replyTo: {
          state: 'available',
          id: 'm-1',
          author: 'visitor',
          excerpt: 'Could you check order #2472?',
        },
      });
      expect((await agent.history({ ...a, limit: 1 })).items).toEqual([
        { ...sent, delivery: 'delivered', version: 2 },
      ]);
      const download = await agent.download!(input);
      expect(download.type).toBe(pixel.type);
      expect(await download.arrayBuffer()).toEqual(await pixel.arrayBuffer());
      const reply = await agent.send({
        ...a,
        clientId: 'reply',
        text: 'Received',
        replyToId: sent.id,
      });
      expect(reply.replyTo).toEqual({
        id: sent.id,
        author: 'visitor',
        excerpt: pixel.name,
        state: 'available',
      });
      await expect(
        visitor.send({ ...request, replyToId: 'm-2' }),
      ).rejects.toMatchObject({ code: 'KEY_CONFLICT' });
      await expect(
        visitor.send({ ...request, attachmentId: 'different' }),
      ).rejects.toMatchObject({ code: 'KEY_CONFLICT' });
      await expect(
        visitor.send({ ...request, clientId: 'duplicate' }),
      ).rejects.toMatchObject({ code: 'ATTACHMENT_UNAVAILABLE' });
    });

    it('rejects local files instead of sending just the caption', async () => {
      const guest = await connect('guest', 'local-file');
      await expect(
        guest.send({ ...b, clientId: 'draft', text: 'Notes', files: [note] }),
      ).rejects.toMatchObject({ code: 'UPLOAD_REQUIRED', rejected: true });
      expect((await guest.history({ ...b, limit: 10 })).items).toEqual([]);
    });

    it('confirms one file across single and multiple attachment retries', async () => {
      const guest = await connect('guest', 'single-retry');
      for (const clientId of ['single', 'list']) {
        const { id } = await guest.upload!(note, b);
        const single = { ...b, clientId, text: '', attachmentId: id };
        const list = { ...b, clientId, text: '', attachmentIds: [id] };
        const first = await guest.send(clientId === 'single' ? single : list);
        const retry = await guest.send(clientId === 'single' ? list : single);
        expect(retry).toEqual(first);
      }
      expect((await guest.history({ ...b, limit: 10 })).items).toHaveLength(2);
    });

    it('publishes the whole album atomically, rejects reordered retries and revokes every download', async () => {
      const guest = await connect('guest', 'album');
      const agent = await connect('agent', 'album', {
        format: format === 'standard' ? 'alternate' : 'standard',
      });
      const pdf = new File(
        ['%PDF-1.7\n1 0 obj\n<<>>\nendobj\n%%EOF'],
        'book.pdf',
        { type: 'application/pdf' },
      );
      const files = await Promise.all(
        [pixel, pdf, pixel].map((file) => guest.upload!(file, b)),
      );
      const ids = files.map((file) => file.id);
      const request = { ...b, text: '', clientId: 'album', attachmentIds: ids };
      for (const invalid of [
        [],
        [ids[0], ids[0]],
        Array.from({ length: 11 }, (_, i) => String(i)),
      ]) {
        await expect(
          guest.send({ ...request, attachmentIds: invalid }),
        ).rejects.toMatchObject({ code: 'INVALID_MESSAGE' });
      }
      await expect(
        guest.send({ ...request, attachmentIds: [ids[0], 'missing'] }),
      ).rejects.toMatchObject({ scope: 'resource' });
      await expect(
        agent.download!({ ...b, attachmentId: ids[0] }),
      ).rejects.toMatchObject({ scope: 'resource' });
      const row = await guest.send(request);
      expect(row.attachments).toEqual(files);
      expect((await guest.send(request)).id).toBe(row.id);
      await expect(
        guest.send({ ...request, attachmentIds: [...ids].reverse() }),
      ).rejects.toMatchObject({ code: 'KEY_CONFLICT' });
      const history = await agent.history({ ...b, limit: 10 });
      expect(history.items).toMatchObject([{ attachments: files }]);
      expect((await agent.download!({ ...b, attachmentId: ids[1] })).type).toBe(
        pdf.type,
      );
      await guest.deleteMessage!({ ...b, messageId: row.id });
      for (const attachmentId of ids) {
        await expect(
          agent.download!({ ...b, attachmentId }),
        ).rejects.toMatchObject({ scope: 'resource' });
      }
      expect((await guest.send(request)).unavailable).toBe(true);
      expect(
        JSON.stringify(await agent.changes({ ...b, after: '0' })),
      ).not.toContain('book.pdf');
    });

    it('isolates files and originals across dialogs and rooms', async () => {
      const guest = await connect('guest', 'protected');
      const visitor = await connect('visitor', 'protected');
      const agent = await connect('agent', 'protected');
      const other = await connect('guest', 'other');
      const file = await guest.upload!(note, b);
      const request = {
        ...b,
        attachmentId: file.id,
        clientId: 'note',
        text: 'See attached',
      };
      const sent = await guest.send(request);
      await expect(visitor.upload!(note, b)).rejects.toMatchObject({
        scope: 'dialog',
      });
      await expect(visitor.download!(request)).rejects.toMatchObject({
        scope: 'dialog',
      });
      for (const [client, context] of [
        [agent, a],
        [other, b],
      ] as const) {
        await expect(
          client.download!({ ...request, ...context }),
        ).rejects.toMatchObject({
          code: 'ATTACHMENT_UNAVAILABLE',
          scope: 'resource',
          retryable: false,
        });
        await expect(
          client.send({ ...request, ...context }),
        ).rejects.toMatchObject({
          code: 'ATTACHMENT_UNAVAILABLE',
          scope: 'resource',
        });
        await expect(
          client.send({
            ...context,
            clientId: 'wrong',
            text: 'Reply',
            replyToId: sent.id,
          }),
        ).rejects.toMatchObject({
          code: 'QUOTE_UNAVAILABLE',
          scope: 'resource',
        });
      }
      expect(await (await agent.download!(request)).text()).toBe('Order #42');
      guest.dispose!();
      await expect(guest.download!(request)).rejects.toMatchObject({
        scope: 'session',
      });
    });

    it('redacts history, replayed events, downloads and retries when the sender deletes an original', async () => {
      const guest = await connect('guest', 'deleted');
      const agent = await connect('agent', 'deleted');
      const file = await guest.upload!(note, b);
      const original = {
        ...b,
        clientId: 'question',
        text: 'Private question',
        attachmentId: file.id,
      };
      const sent = await guest.send(original);
      const request = {
        ...b,
        clientId: 'answer',
        text: 'Answer',
        replyToId: sent.id,
      };
      const reply = await agent.send(request);
      expect(reply.replyTo).toMatchObject({
        state: 'available',
        excerpt: original.text,
      });
      const deletion = { ...b, messageId: sent.id };
      await expect(agent.deleteMessage!(deletion)).rejects.toMatchObject({
        scope: 'resource',
        code: 'MESSAGE_UNAVAILABLE',
      });
      await guest.deleteMessage!(deletion);
      await guest.deleteMessage!(deletion);
      const changes = await agent.changes({ ...b, after: '0' });
      const hidden = { id: sent.id, state: 'unavailable' };
      expect(changes.items).toHaveLength(2);
      expect(changes.items[0]).toMatchObject({
        id: sent.id,
        version: 2,
        unavailable: true,
        body: '',
      });
      expect(changes.items[1]).toEqual({
        ...reply,
        replyTo: hidden,
        version: 2,
      });
      expect(JSON.stringify(changes)).not.toContain(original.text);
      expect(JSON.stringify(changes)).not.toContain(note.name);
      expect((await agent.history({ ...b, limit: 2 })).items).toEqual(
        changes.items,
      );
      expect(await guest.send(original)).toEqual(changes.items[0]);
      expect(await agent.send(request)).toEqual(changes.items[1]);
      await expect(
        agent.send({ ...request, clientId: 'another' }),
      ).rejects.toMatchObject({
        scope: 'resource',
        code: 'QUOTE_UNAVAILABLE',
      });
      await expect(guest.download!(original)).rejects.toMatchObject({
        scope: 'resource',
        code: 'ATTACHMENT_UNAVAILABLE',
      });
    });

    it('checks size, bytes and format independently of picker validation', async () => {
      const guest = await connect('guest', 'validation');
      for (const file of [
        new File(['not a picture'], 'fake.png', { type: 'image/png' }),
        new File(['not a picture'], 'fake.jpg', { type: 'image/jpeg' }),
        new File([pixel], 'binary.txt', { type: 'text/plain' }),
        new File(['<svg/>'], 'logo.svg', { type: 'image/svg+xml' }),
      ]) {
        await expect(guest.upload!(file, b)).rejects.toMatchObject({
          code: 'UNSUPPORTED_FILE',
          retryable: false,
          rejected: true,
        });
      }
      await expect(
        guest.upload!(new File([], 'empty.txt', { type: note.type }), b),
      ).rejects.toMatchObject({ code: 'INVALID_FILE' });
      const large = new File([new Uint8Array(maxBytes + 1)], 'big.txt', {
        type: note.type,
      });
      await expect(guest.upload!(large, b)).rejects.toMatchObject({
        code: 'FILE_TOO_LARGE',
      });
      await expect(
        guest.upload!(note, { ...b, signal: AbortSignal.abort() }),
      ).rejects.toMatchObject({ name: 'AbortError' });
      await expect(
        guest.send({ ...b, text: '   ', clientId: 'empty' }),
      ).rejects.toMatchObject({ code: 'INVALID_MESSAGE' });
      expect((await guest.history({ ...b, limit: 30 })).items).toEqual([]);
    });

    it('scopes permissions and operations to the active session, room and dialog', async () => {
      const guest = await connect('guest', 'access');
      const visitor = await connect('visitor', 'access');
      const agent = await connect('agent', 'separate');
      await guest.send({ ...b, clientId: '1', text: 'Private' });
      await expect(visitor.history({ ...b, limit: 30 })).rejects.toMatchObject({
        scope: 'dialog',
      });
      await expect(guest.changes({ ...a, after: '0' })).rejects.toMatchObject({
        scope: 'dialog',
      });
      await expect(
        guest.send({ ...a, clientId: '2', text: 'Hello' }),
      ).rejects.toMatchObject({ scope: 'dialog' });
      await expect(
        visitor.read!({ ...b, messageId: 'm-1' }),
      ).rejects.toMatchObject({ scope: 'dialog' });
      expect((await agent.history({ ...b, limit: 30 })).items).toEqual([]);
      await expect(
        visitor.changes({ ...a, after: 'NaN' }),
      ).rejects.toMatchObject({
        scope: 'operation',
        code: 'INVALID_CURSOR',
      });
      const pending = visitor.openSession({ widgetId: 'expired', signal });
      visitor.dispose!();
      await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
      await expect(visitor.history({ ...a, limit: 30 })).rejects.toMatchObject({
        scope: 'session',
      });
    });
  },
);

it('allows the playground preflight and denies an unrelated origin', async () => {
  const origin = 'http://127.0.0.1:5173';
  const preflight = await fetch(baseUrl + '/session', {
    method: 'OPTIONS',
    headers: {
      'Origin': origin,
      'Access-Control-Request-Method': 'POST',
      'Access-Control-Request-Headers': 'Authorization, Content-Type',
    },
  });
  expect(preflight.status).toBe(204);
  expect(preflight.headers.get('Access-Control-Allow-Origin')).toBe(origin);
  expect(preflight.headers.get('Access-Control-Allow-Methods')).toContain(
    'DELETE',
  );
  expect(preflight.headers.has('Access-Control-Allow-Credentials')).toBe(false);
  const denied = await fetch(baseUrl + '/session', {
    method: 'POST',
    headers: { Origin: 'https://other.invalid' },
  });
  expect(denied.status).toBe(403);
  expect(denied.headers.has('Access-Control-Allow-Origin')).toBe(false);
});

it('allows a cross-origin multipart request with one file and protects its bytes independently', async () => {
  const origin = 'http://127.0.0.1:5189';
  const session = await fetch(baseUrl + '/session', {
    method: 'POST',
    headers: { Origin: origin, Authorization: 'Bearer demo-visitor' },
    body: JSON.stringify({ widgetId: 'cors' }),
  });
  const headers = {
    Origin: origin,
    Authorization: `Bearer ${(await session.json()).token}`,
  };
  const url = baseUrl + '/dialogs/a/attachments';
  const body = new FormData();
  body.append('file', note);
  const upload = await fetch(url, { method: 'POST', headers, body });
  expect(upload.headers.get('Access-Control-Allow-Origin')).toBe(origin);
  const path = url + '/' + (await upload.json()).id;
  const bytes = await fetch(path, { headers });
  expect(bytes.headers.get('Access-Control-Allow-Origin')).toBe(origin);
  expect(bytes.headers.get('X-Content-Type-Options')).toBe('nosniff');
  expect(bytes.headers.get('Cache-Control')).toBe('no-store');
  expect(await bytes.text()).toBe(await note.text());
  expect((await fetch(path)).status).toBe(401);
  const denied = await fetch(path, {
    headers: { ...headers, 'X-Demo-Failure': 'resource' },
  });
  expect(denied.status).toBe(403);
  expect(await denied.json()).toMatchObject({
    scope: 'resource',
    code: 'ATTACHMENT_UNAVAILABLE',
  });
  body.append('file', note);
  const multiple = await fetch(url, { method: 'POST', headers, body });
  expect(multiple.status).toBe(400);
  expect(await multiple.json()).toMatchObject({ code: 'EXPECTED_ONE_FILE' });
  const malformed = await fetch(url, {
    method: 'POST',
    headers: {
      ...headers,
      'Content-Type': 'multipart/form-data; boundary=broken',
    },
    body: 'invalid',
  });
  expect(malformed.status).toBe(400);
  const external = await fetch(url, {
    method: 'POST',
    headers: { ...headers, Origin: 'https://other.invalid' },
    body,
  });
  expect(external.status).toBe(403);
  expect(external.headers.has('Access-Control-Allow-Origin')).toBe(false);
});

it('ignores stale private fields and untrusted links in alternate responses', async () => {
  const adapter = createHttpAdapter({
    baseUrl,
    format: 'alternate',
    identity: 'agent',
  });
  const asset = {
    key: 'file',
    category: 'file',
    label: 'note.txt',
    bytes: note.size,
    href: 'https://external.invalid/private',
  };
  const record = {
    message_id: 'm',
    position: 1,
    revision: 2,
    timestamp: Date.now(),
    receipt: 1,
    author: 'guest',
    content: 'Answer',
    asset,
    reference: {
      key: 'original',
      hidden: true,
      label: 'private',
      snippet: 'private',
    },
  };
  const malformed = vi
    .spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce(
      Response.json({
        updates: [
          record,
          {
            ...record,
            message_id: 'deleted',
            position: 2,
            content: 'private',
            deleted: true,
          },
        ],
        next: '2',
      }),
    )
    .mockResolvedValueOnce(
      new Response('<p>private</p>', {
        headers: { 'Content-Type': 'text/html' },
      }),
    )
    .mockResolvedValueOnce(Response.json({ asset: { ...asset, bytes: -1 } }));
  try {
    const page = await adapter.changes({ ...b, after: '0' });
    expect(page.items[0].replyTo).toEqual({
      id: 'original',
      state: 'unavailable',
    });
    expect(page.items[0].attachment).toEqual({
      id: 'file',
      name: 'note.txt',
      size: note.size,
      kind: 'file',
    });
    expect(page.items[1].attachment).toBeUndefined();
    expect(page.items[1].replyTo).toBeUndefined();
    expect(JSON.stringify(page)).not.toContain('private');
    await expect(
      adapter.download!({ ...b, attachmentId: 'file' }),
    ).rejects.toMatchObject({
      scope: 'resource',
      code: 'ATTACHMENT_UNAVAILABLE',
    });
    expect(malformed.mock.calls[1][0]).toBe(
      baseUrl + '/alt/dialogs/b/attachments/file',
    );
    await expect(adapter.upload!(note, b)).rejects.toMatchObject({
      code: 'INVALID_RESPONSE',
    });
  } finally {
    malformed.mockRestore();
  }
});

it('rejects malformed or duplicate conversation summaries', async () => {
  const adapter = createHttpAdapter({
    baseUrl,
    identity: 'agent',
    format: 'standard',
  });
  const row = { id: 'a', title: 'Alex', unreadCount: 0 };
  const fetch = vi.spyOn(globalThis, 'fetch');
  try {
    for (const items of [
      null,
      [row, row],
      [{ ...row, unreadCount: -1 }],
      [{ ...row, status: 'missing' }],
      [{ ...row, updatedAt: 'invalid' }],
    ]) {
      fetch.mockResolvedValueOnce(Response.json({ items }));
      await expect(adapter.dialogs({ signal })).rejects.toMatchObject({
        code: 'INVALID_RESPONSE',
      });
    }
  } finally {
    fetch.mockRestore();
  }
});

it('uses host authorization and maps alternate updates for a standard send', async () => {
  const visitor = createHttpAdapter({
    baseUrl,
    identity: 'visitor',
    format: 'standard',
  });
  const agent = createHttpAdapter({
    baseUrl,
    identity: 'agent',
    authorization: 'Bearer demo-agent',
    format: 'alternate',
  });
  const request = { widgetId: 'mixed', signal };
  await Promise.all([visitor.openSession(request), agent.openSession(request)]);
  const page = await agent.history({ ...a, limit: 1 });
  const sent = await visitor.send({
    ...a,
    clientId: 'id-1',
    text: 'Confirmed',
  });
  const changes = await agent.changes({ ...a, after: page.after });
  expect(changes.items).toContainEqual(sent);
  const invalid = createHttpAdapter({
    baseUrl,
    identity: 'agent',
    authorization: 'Bearer expired',
    format: 'alternate',
  });
  await expect(invalid.openSession(request)).rejects.toMatchObject({
    code: 'INVALID_IDENTITY',
    scope: 'session',
  });
});

it('rejects malformed pages and mismatched confirmations without leaking raw data', async () => {
  const adapter = createHttpAdapter({
    baseUrl,
    format: 'standard',
    identity: 'agent',
  });
  await expect(
    adapter.history({ ...a, limit: 30, signal: AbortSignal.abort() }),
  ).rejects.toMatchObject({ name: 'AbortError' });
  const malformed = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
    Response.json({
      items: [{ createdAt: 'private' }],
      after: '2',
    }),
  );
  try {
    await expect(adapter.changes({ ...a, after: '1' })).rejects.toEqual({
      scope: 'operation',
      code: 'INVALID_RESPONSE',
      retryable: true,
    });
    await adapter.openSession({ widgetId: 'malformed', signal });
    const sent = await adapter.send({
      ...a,
      clientId: 'first',
      text: 'Original',
    });
    malformed.mockResolvedValueOnce(Response.json(sent));
    await expect(
      adapter.send({ ...a, clientId: 'second', text: 'Next' }),
    ).rejects.toEqual({
      scope: 'operation',
      code: 'INVALID_CONFIRMATION',
      retryable: true,
    });
  } finally {
    malformed.mockRestore();
  }
});
