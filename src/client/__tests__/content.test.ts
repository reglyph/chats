import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { Attachment, Quote } from '@reglyph/chats';
import type { RemoteMessage, SupportAdapter } from '../types/index.js';
import { deferred, empty, record, setup } from './fixture.js';

const file = new File(['abc'], 'route.png', { type: 'image/png' });
const picture: Attachment = {
  id: 'asset',
  name: file.name,
  kind: 'image',
  size: file.size,
};
const original = record(1, { attachment: picture });
const quote: Quote = {
  state: 'available',
  id: original.id,
  excerpt: original.body,
  author: 'visitor',
};
const revoked: Quote = { state: 'unavailable', id: original.id };
const reply = record(2, { replyTo: quote, body: 'Answer' });
const removed = record(2, { replyTo: revoked, body: 'Answer', version: 2 });
const revoke = vi.fn();
const transient = { scope: 'operation', code: 'TEMPORARY', retryable: true };

beforeEach(() => {
  let seq = 0;

  revoke.mockClear();
  vi.stubGlobal(
    'URL',
    class extends URL {
      static createObjectURL() {
        return 'blob:https://example.org/' + ++seq;
      }

      static revokeObjectURL = revoke;
    },
  );
});

afterEach(() => vi.unstubAllGlobals());

function clientWithFiles(overrides: Partial<SupportAdapter> = {}) {
  return setup({
    openSession: async () => ({
      viewerId: 'visitor',
      dialogId: 'a',
      filePolicy: { accept: ['image/png'], maxBytes: 3 },
    }),
    history: async () => ({ ...empty, items: [record(1)] }),
    upload: async () => picture,
    ...overrides,
  });
}

it('keeps selection order and retries or cancels an individual file without losing the batch', async () => {
  const first = deferred<Attachment>();
  const removed = deferred<Attachment>();
  const upload = vi
    .fn<NonNullable<SupportAdapter['upload']>>()
    .mockReturnValueOnce(first.promise)
    .mockReturnValueOnce(removed.promise)
    .mockRejectedValueOnce(transient)
    .mockResolvedValueOnce({ ...picture, id: 'third' });
  const send = vi.fn<SupportAdapter['send']>().mockResolvedValue(
    record(2, {
      body: '',
      attachments: [picture, { ...picture, id: 'third' }],
    }),
  );
  const client = clientWithFiles({ upload, send });

  await client.connect();
  const batch = client.selectFiles([file, file, file]);

  await Promise.resolve();
  client.removeAttachment(1);
  expect(upload.mock.calls[1][1].signal.aborted).toBe(true);
  expect(upload.mock.calls[0][1].signal.aborted).toBe(false);
  expect(client.getSnapshot().attachments?.map((item) => item.state)).toEqual([
    'uploading',
    'failed',
  ]);
  const payload = { text: '', attachmentIds: [picture.id, 'third'] };

  expect(client.commit(payload)).toBe(false);
  await client.retryUpload(undefined, 1);
  first.resolve(picture);
  removed.resolve({ ...picture, id: 'ignored' });
  await batch;
  expect(
    client.commit({ ...payload, attachmentIds: ['third', picture.id] }),
  ).toBe(false);
  expect(client.commit(payload)).toBe(true);
  expect(send).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining(payload),
  );
  expect(client.getSnapshot().attachments).toBeUndefined();
  await Promise.resolve();
  expect(
    client.getSnapshot().rows[1].message.attachments?.map((item) => item.id),
  ).toEqual(payload.attachmentIds);
  client.dispose();
  expect(revoke).toHaveBeenCalledTimes(4);
});

it('stops a batch when the first upload ends the session synchronously', async () => {
  const upload = vi.fn<NonNullable<SupportAdapter['upload']>>(() => {
    throw { scope: 'session', code: 'GONE', retryable: false };
  });
  const client = clientWithFiles({ upload });

  await client.connect();
  await client.selectFiles([file, file, file]);
  expect(upload).toHaveBeenCalledOnce();
  expect(upload.mock.calls[0][1].signal.aborted).toBe(true);
  expect(revoke).toHaveBeenCalledExactlyOnceWith('blob:https://example.org/1');
  client.dispose();
});

it('skips a file removed by a subscriber before the upload starts', async () => {
  const upload = vi.fn(async () => picture);
  const client = clientWithFiles({ upload });

  await client.connect();
  const unsubscribe = client.subscribe(() => {
    if (client.getSnapshot().attachments?.length) client.removeAttachment();
  });

  await client.selectFile(file);
  unsubscribe();
  expect(upload).not.toHaveBeenCalled();
  expect(revoke).toHaveBeenCalledOnce();
  client.dispose();
});

it('cancels the previous selection, ignores late results and releases previews once', async () => {
  const held = deferred<Attachment>();
  const upload = vi
    .fn<NonNullable<SupportAdapter['upload']>>()
    .mockReturnValueOnce(held.promise)
    .mockResolvedValue(picture);
  const client = clientWithFiles({ upload });

  await client.connect();
  client.setDraft('Text');
  client.setReply('remote-m-1');
  const first = client.selectFile(file);

  expect(client.commit({ text: 'Text', replyToId: 'm-1' })).toBe(false);
  await client.selectFile(file);
  expect(upload.mock.calls[0][1].signal.aborted).toBe(true);
  held.resolve({ ...picture, id: 'stale' });
  await first;
  expect(client.getSnapshot().attachment).toMatchObject({
    state: 'ready',
    file: { id: picture.id },
  });
  client.removeAttachment();
  expect(client.getSnapshot()).toMatchObject({
    draft: 'Text',
    replyTo: quote,
    attachment: undefined,
  });
  client.dispose();
  expect(revoke.mock.calls).toEqual([
    ['blob:https://example.org/1'],
    ['blob:https://example.org/2'],
  ]);
});

it('blocks invalid selections without transfer, and aborts in-flight removal and sign-out', async () => {
  const held = deferred<Attachment>();
  const upload = vi
    .fn<NonNullable<SupportAdapter['upload']>>()
    .mockReturnValue(held.promise);
  const client = clientWithFiles({ upload });

  await client.connect();

  for (const invalid of [
    new File([], 'empty'),
    new File(['a'], 'unknown'),
    new File(['abcd'], 'large'),
  ]) {
    await client.selectFile(invalid);
    expect(client.getSnapshot().attachment).toMatchObject({
      state: 'failed',
      retryable: false,
    });
    await client.retryUpload();
  }

  expect(upload).not.toHaveBeenCalled();
  const first = client.selectFile(file);

  client.removeAttachment();
  const second = client.selectFile(file);

  client.setDraft('Old draft');
  client.setReply('remote-m-1');
  await client.connect();
  expect(upload.mock.calls.every(([, { signal }]) => signal.aborted)).toBe(
    true,
  );
  held.resolve(picture);
  await Promise.all([first, second]);
  const { draft, attachment, replyTo } = client.getSnapshot();

  expect([draft, attachment, replyTo]).toEqual(['', undefined, undefined]);
  expect(revoke).toHaveBeenCalledTimes(2);
});

it('retries a custom upload and a rejected POST without borrowing the next draft', async () => {
  const url = '/file.png';
  const upload = vi
    .fn<NonNullable<SupportAdapter['upload']>>()
    .mockRejectedValueOnce(transient)
    .mockResolvedValue({ ...picture, url });
  const send = vi
    .fn<SupportAdapter['send']>()
    .mockRejectedValueOnce({ ...transient, rejected: true })
    .mockResolvedValue({ ...reply, attachment: picture });
  const client = clientWithFiles({ send });

  await client.connect();
  client.setDraft('Answer');
  client.setReply('remote-m-1');
  await client.selectFile(file, upload);
  expect(client.getSnapshot()).toMatchObject({
    draft: 'Answer',
    replyTo: quote,
    attachment: { state: 'failed', retryable: true },
  });
  await client.retryUpload(upload);
  expect(
    client.commit({ text: 'Answer', attachmentId: 'stale', replyToId: 'm-1' }),
  ).toBe(false);
  const payload = {
    text: 'Answer',
    attachmentId: picture.id,
    replyToId: 'm-1',
  };

  expect(client.commit(payload)).toBe(true);
  client.setDraft('Later');
  await Promise.resolve();
  const failed = client.getSnapshot().rows[1].message;

  expect(failed).toMatchObject({
    attachment: { url },
    replyTo: quote,
    delivery: 'failed',
  });
  client.retry(failed.id);
  expect(send.mock.calls[0][0]).toMatchObject(payload);
  expect(send.mock.calls[0][0]).toEqual(send.mock.calls[1][0]);
  await Promise.resolve();
  expect(client.getSnapshot().draft).toBe('Later');
  expect(client.getSnapshot().rows[1].message.id).toBe(failed.id);
  client.setReply(failed.id);
  expect(client.getSnapshot().replyTo?.id).toBe(reply.id);
  expect(revoke).toHaveBeenCalledTimes(2);
});

it('v2 revocation wins over a v1 page and POST, including downloaded and draft previews', async () => {
  const page = deferred<Awaited<ReturnType<SupportAdapter['history']>>>();
  const post = deferred<RemoteMessage>();
  const send = vi.fn<SupportAdapter['send']>().mockReturnValue(post.promise);
  const client = clientWithFiles({
    history: async ({ before }) =>
      before ? page.promise : { ...empty, items: [original], before: 'old' },
    download: async () => file,
    send,
    changes: async () => ({ ...empty, items: [removed] }),
  });

  await client.connect();
  client.download(picture.id);
  await vi.waitFor(() =>
    expect(client.getSnapshot().rows[0].message.attachment?.url).toBeTruthy(),
  );
  client.setReply('remote-m-1');
  client.commit({ text: 'Answer', replyToId: 'm-1' });
  const key = client.getSnapshot().rows[1].message.id;

  client.setReply('remote-m-1');
  const history = client.history('older');

  await client.poll();
  expect(revoke).toHaveBeenCalledOnce();
  expect(client.getSnapshot().replyTo).toEqual(revoked);
  expect(client.commit({ text: 'New', replyToId: 'm-1' })).toBe(false);
  page.resolve({ ...empty, items: [original, reply] });
  post.resolve({ ...reply, clientId: send.mock.calls[0][0].clientId });
  await history;
  const { rows } = client.getSnapshot();

  expect(rows).toHaveLength(2);
  expect(rows[1].message).toMatchObject({ id: key, replyTo: revoked });
  expect(rows[0].remote).toMatchObject({
    unavailable: true,
    body: '',
    attachment: undefined,
  });
  expect(JSON.stringify(rows)).not.toContain(original.body);
});

it('waits for the existing history request before navigating to the original', async () => {
  const page = deferred<Awaited<ReturnType<SupportAdapter['history']>>>();
  const client = setup({
    history: async ({ before }) =>
      before ? page.promise : { ...empty, items: [reply], before: 'old' },
  });

  await client.connect();
  const pending = client.history('older');
  const key = client.findOriginal('m-1');

  page.resolve({ ...empty, items: [record(1)] });
  await pending;
  expect(await key).toBe('remote-m-1');
  expect(await client.findOriginal('missing')).toBeUndefined();
});

it('stops navigating after A → B → A even if the old page arrives on return', async () => {
  const page = deferred<Awaited<ReturnType<SupportAdapter['history']>>>();
  const client = setup({
    history: async ({ dialogId, before }) => {
      if (dialogId === 'b') return empty;

      return before
        ? page.promise
        : { ...empty, items: [reply], before: 'old' };
    },
  });

  await client.connect();
  const navigation = client.findOriginal('m-1');

  await client.select('b');
  await client.select('a');
  page.resolve({ ...empty, items: [record(1)] });
  expect(await navigation).toBeUndefined();
  expect(await client.findOriginal('m-1')).toBe('remote-m-1');
});

it('ignores a late delete failure after selecting a different quote', async () => {
  const pending = deferred<void>();
  const client = clientWithFiles({
    history: async () => ({ ...empty, items: [record(1), record(2)] }),
    deleteMessage: () => pending.promise,
  });

  await client.connect();
  client.setReply('remote-m-1');
  const deletion = client.deleteOriginal();

  client.setReply('remote-m-2');
  pending.reject(transient);
  await deletion;
  expect(client.getSnapshot().replyTo?.id).toBe('m-2');
  expect(client.getSnapshot().deleteError).toBeUndefined();
});

it('retains the host file URL when editing without a rejected quote', async () => {
  const uploaded = { ...picture, url: '/uploads/host.png' };
  const client = clientWithFiles({
    send: async () => {
      throw {
        scope: 'resource',
        code: 'QUOTE_UNAVAILABLE',
        retryable: false,
        rejected: true,
      };
    },
  });

  await client.connect();
  client.setReply('remote-m-1');
  await client.selectFile(file, async () => uploaded);
  client.commit({ text: 'Keep', replyToId: 'm-1', attachmentId: picture.id });
  await Promise.resolve();
  client.editRejected(client.getSnapshot().rows[1].message.id);
  expect(client.getSnapshot().attachment).toEqual({
    state: 'ready',
    file: uploaded,
  });
  expect(revoke).toHaveBeenCalledExactlyOnceWith('blob:https://example.org/1');
});

it('limits simultaneous transfers and drops queued and late results on sign-out', async () => {
  const held = deferred<Blob>();
  const download = vi
    .fn<NonNullable<SupportAdapter['download']>>()
    .mockReturnValue(held.promise);
  const items = Array.from({ length: 5 }, (_, i) =>
    record(i + 1, { attachment: { ...picture, id: String(i) } }),
  );
  const client = clientWithFiles({
    history: async () => ({ ...empty, items }),
    download,
  });

  await client.connect();
  expect(download).not.toHaveBeenCalled();

  for (const id of ['0', '0', '1', '2', '3', '4']) client.download(id);

  expect(download.mock.calls.map(([input]) => input.attachmentId)).toEqual([
    '0',
    '1',
    '2',
  ]);
  client.dispose();
  expect(download.mock.calls.every(([{ signal }]) => signal.aborted)).toBe(
    true,
  );
  held.resolve(file);
  await held.promise;
  await Promise.resolve();
  expect(download).toHaveBeenCalledTimes(3);
  expect(revoke).not.toHaveBeenCalled();
  expect(client.getSnapshot().rows).toHaveLength(0);
});

it('aborts revoked transfers and starts a queued document even if the adapter ignores abort', async () => {
  const held = deferred<Blob>();
  const download = vi
    .fn<NonNullable<SupportAdapter['download']>>()
    .mockImplementation(({ attachmentId }) =>
      attachmentId === 'doc' ? Promise.resolve(file) : held.promise,
    );
  const photos = [1, 2, 3].map((n) =>
    record(n, { attachment: { ...picture, id: String(n) } }),
  );
  const doc = record(4, {
    attachment: { id: 'doc', kind: 'file', name: 'order.pdf', size: 3 },
  });
  const client = clientWithFiles({
    history: async () => ({ ...empty, items: [...photos, doc] }),
    changes: async () => ({
      after: 'revoked',
      items: photos.map((photo) => ({
        ...photo,
        version: 2,
        unavailable: true,
      })),
    }),
    download,
  });

  await client.connect();

  for (const id of ['1', '2', '3', 'doc']) client.download(id);

  expect(download).toHaveBeenCalledTimes(3);
  await client.poll();
  const requests = download.mock.calls.map(([input]) => input);

  expect(requests.slice(0, 3).every(({ signal }) => signal.aborted)).toBe(true);
  await vi.waitFor(() =>
    expect(client.getSnapshot().rows[3].message.attachment?.url).toBeTruthy(),
  );
  expect(download).toHaveBeenCalledTimes(4);
  expect(download.mock.calls[3][0].signal.aborted).toBe(false);
  held.resolve(file);
  await held.promise;
  expect(client.getSnapshot().rows[0].message.attachment).toBeUndefined();
  client.dispose();
  expect(revoke).toHaveBeenCalledExactlyOnceWith('blob:https://example.org/1');
});

it('preserves untouched file rows but updates a download in the middle of an album', async () => {
  const held = deferred<Blob>();
  const album = record(2, {
    attachments: [
      { ...picture, id: 'a' },
      { ...picture, id: 'b' },
      { ...picture, id: 'c' },
    ],
  });
  const client = clientWithFiles({
    history: async () => ({ ...empty, items: [original, album] }),
    changes: async () => ({ after: 'next', items: [record(3)] }),
    download: () => held.promise,
  });

  await client.connect();
  const [first, second] = client.getSnapshot().rows;

  await client.poll();
  expect(client.getSnapshot().rows[0]).toBe(first);
  expect(client.getSnapshot().rows[1]).toBe(second);

  client.download('b');
  const pending = client.getSnapshot().rows[1];

  expect(pending.downloads?.get('b')).toBe('loading');
  expect(second.downloads?.get('b')).toBe('preview');
  held.resolve(file);
  await vi.waitFor(() =>
    expect(
      client.getSnapshot().rows[1].message.attachments?.[1].url,
    ).toBeTruthy(),
  );
  expect(pending.message.attachments?.[1].url).toBeUndefined();
  expect(client.getSnapshot().rows[0]).toBe(first);
  client.dispose();
});

it('keeps a shared download alive until its last message is withdrawn', async () => {
  const held = deferred<Blob>();
  const download = vi
    .fn<NonNullable<SupportAdapter['download']>>()
    .mockReturnValue(held.promise);
  const other = record(2, { attachment: picture });
  const client = clientWithFiles({
    history: async () => ({ ...empty, items: [original, other] }),
    changes: async ({ after }) => ({
      after: 'next',
      items: [
        {
          ...(after === 'initial' ? original : other),
          version: 2,
          unavailable: true,
        },
      ],
    }),
    download,
  });

  await client.connect();
  client.download(picture.id);
  const { signal } = download.mock.calls[0][0];

  await client.poll();
  expect(signal.aborted).toBe(false);
  await client.poll();
  expect(signal.aborted).toBe(true);
  held.reject({ scope: 'session', code: 'EXPIRED', retryable: false });
  await Promise.resolve();
  expect(client.getSnapshot().error).toBeUndefined();
  expect(download).toHaveBeenCalledOnce();
});

it('evicts old blob URLs without starting another preview or revoking a host URL', async () => {
  const big = new Blob(['preview']);

  Object.defineProperty(big, 'size', { value: 17 * 1024 * 1024 });
  const download = vi.fn(async () => big);
  const items = [
    original,
    record(2, { attachment: { ...picture, id: 'next' } }),
    record(3, { attachment: { ...picture, id: 'host', url: '/host.png' } }),
  ];
  const client = clientWithFiles({
    history: async () => ({ ...empty, items }),
    download,
  });

  await client.connect();
  client.download(picture.id);
  await Promise.resolve();
  client.download('next');
  await Promise.resolve();
  expect(revoke).toHaveBeenCalledExactlyOnceWith('blob:https://example.org/1');
  expect(client.getSnapshot().rows[0].download).toBe('idle');
  expect(client.getSnapshot().rows[0].message.attachment?.url).toBeUndefined();
  await client.history('check');
  expect(download).toHaveBeenCalledTimes(2);
  expect(client.getSnapshot().rows[2].message.attachment?.url).toBe(
    '/host.png',
  );
  client.download(picture.id);
  await Promise.resolve();
  expect(client.getSnapshot().rows[0].message.attachment?.url).toBe(
    'blob:https://example.org/3',
  );
  client.dispose();
  expect(revoke).toHaveBeenCalledTimes(3);
});

it('keeps file denial local and retries only a transient download', async () => {
  const download = vi
    .fn<NonNullable<SupportAdapter['download']>>()
    .mockImplementationOnce(() => {
      throw { scope: 'resource', code: 'FORBIDDEN', retryable: false };
    })
    .mockRejectedValueOnce(transient)
    .mockResolvedValue(file);
  const client = clientWithFiles({
    history: async () => ({
      ...empty,
      items: [original, record(2, { attachment: { ...picture, id: 'retry' } })],
    }),
    download,
  });

  await client.connect();
  client.setDraft('Stay');
  client.download(picture.id);
  client.download('retry');
  await vi.waitFor(() =>
    expect(client.getSnapshot().rows[1].download).toBe('retry'),
  );
  client.download(picture.id);
  client.download('retry');
  await vi.waitFor(() =>
    expect(client.getSnapshot().rows[1].message.attachment?.url).toBeTruthy(),
  );
  await client.history('check');
  expect(client.getSnapshot().rows[0].message.attachment?.url).toBeUndefined();
  expect(download).toHaveBeenCalledTimes(3);
  expect(client.getSnapshot().draft).toBe('Stay');
  client.dispose();
  expect(revoke).toHaveBeenCalledOnce();
});

it.each(['QUOTE_DELETED', 'QUOTE_REMOVED', 'RESOURCE_GONE'])(
  'keeps the file when a reply fails with %s',
  async (code) => {
    const client = clientWithFiles({
      send: async () => {
        throw { scope: 'resource', code, retryable: false, rejected: true };
      },
    });

    await client.connect();
    client.setReply('remote-m-1');
    await client.selectFile(file);
    client.commit({ text: 'Keep', replyToId: 'm-1', attachmentId: picture.id });
    await Promise.resolve();
    const row = client.getSnapshot().rows[1];

    client.editRejected(row.message.id);
    const state = client.getSnapshot();

    expect(state.draft).toBe('Keep');
    expect(state.attachment).toEqual({ state: 'ready', file: picture });
    expect(state.replyTo).toEqual(code === 'RESOURCE_GONE' ? quote : undefined);
    expect(state.rows[0].message.text).toBe(
      code === 'RESOURCE_GONE' ? original.body : '',
    );
  },
);

it('keeps an uncertain send intact until the server confirms the rejection', async () => {
  const client = clientWithFiles({
    send: async () => {
      throw { scope: 'resource', code: 'QUOTE_UNAVAILABLE', retryable: false };
    },
  });

  await client.connect();
  client.setReply('remote-m-1');
  client.commit({ text: 'Check', replyToId: 'm-1' });
  await Promise.resolve();
  const row = client.getSnapshot().rows[1];

  expect(row.message).toMatchObject({ delivery: 'unknown', replyTo: quote });
  client.editRejected(row.message.id);
  expect(client.getSnapshot().rows).toHaveLength(2);
});

it.each(['QUOTE_UNAVAILABLE', 'ATTACHMENT_UNAVAILABLE'])(
  'offers editing without a rejected part for %s',
  async (code) => {
    const client = clientWithFiles({
      send: async () => {
        throw { scope: 'resource', code, retryable: false, rejected: true };
      },
    });

    await client.connect();
    client.setReply('remote-m-1');
    await client.selectFile(file);
    client.commit({ text: 'Keep', replyToId: 'm-1', attachmentId: picture.id });
    await Promise.resolve();
    const key = client.getSnapshot().rows[1].message.id;

    client.setDraft('New');
    client.editRejected(key);
    expect(client.getSnapshot().draft).toBe('New');
    client.setDraft('');
    client.editRejected(key);
    const state = client.getSnapshot();

    expect(state.draft).toBe('Keep');
    expect(state.attachment?.state).toBe(
      code === 'QUOTE_UNAVAILABLE' ? 'ready' : undefined,
    );
    expect(state.replyTo).toEqual(
      code === 'QUOTE_UNAVAILABLE' ? undefined : quote,
    );
  },
);
