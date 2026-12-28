import { expect, it, vi } from 'vitest';
import { deferred, empty, record, setup } from './fixture.js';
import type { SupportAdapter } from '../types/index.js';

const session = { viewerId: 'visitor', dialogId: 'a' };
const expired = { scope: 'session', code: 'EXPIRED', retryable: false };
const denied = { scope: 'dialog', code: 'DENIED', retryable: false };
const changes = async () => {
  throw expired;
};
const page = { ...empty, items: [record(1)] };

it('resumes text and resolves the reply only from authorized history in the same session scope', async () => {
  const next = deferred<Awaited<ReturnType<SupportAdapter['history']>>>();
  const history = vi
    .fn<SupportAdapter['history']>()
    .mockResolvedValueOnce(page)
    .mockReturnValueOnce(next.promise);
  const upload = vi
    .fn<NonNullable<SupportAdapter['upload']>>()
    .mockResolvedValue({ id: 'old', name: 'a.txt', size: 2, kind: 'file' });
  const send = vi.fn<SupportAdapter['send']>();
  const client = setup({
    history,
    upload,
    send,
    changes,
    openSession: async () => ({
      ...session,
      filePolicy: { accept: ['text/plain'], maxBytes: 32 },
    }),
  });

  await client.connect();
  client.setDraft('Keep this');
  client.setReply('remote-m-1');
  await client.selectFile(new File(['OK'], 'a.txt', { type: 'text/plain' }));
  expect(client.getSnapshot().attachment?.state).toBe('ready');
  await client.poll();
  expect(client.getSnapshot()).toMatchObject({
    draft: '',
    rows: [],
    error: expired,
  });
  expect(client.getSnapshot().replyTo).toBeUndefined();
  const reconnect = client.connect();

  await Promise.resolve();
  expect(client.getSnapshot()).toMatchObject({
    dialogId: 'a',
    loading: true,
    draft: '',
  });
  next.resolve({ ...empty, items: [record(1, { body: 'Revised' })] });
  await reconnect;
  expect(client.getSnapshot()).toMatchObject({
    draft: 'Keep this',
    replyTo: { id: 'm-1', excerpt: 'Revised', state: 'available' },
  });
  expect(client.getSnapshot().attachment).toBeUndefined();
  expect(upload).toHaveBeenCalledOnce();
  expect(send).not.toHaveBeenCalled();
});

it('restores a selected reply even before the visitor starts typing', async () => {
  const client = setup({
    changes,
    history: vi
      .fn<SupportAdapter['history']>()
      .mockResolvedValueOnce(page)
      .mockResolvedValueOnce({
        ...empty,
        items: [record(1, { body: 'Updated' })],
      }),
  });

  await client.connect();
  client.setReply('remote-m-1');
  await client.poll();
  expect(client.getSnapshot().replyTo).toBeUndefined();
  await client.connect();
  expect(client.getSnapshot()).toMatchObject({
    draft: '',
    replyTo: { id: 'm-1', excerpt: 'Updated', state: 'available' },
  });
});

it('does not restore a selected reply for a new viewer with the same dialog ID', async () => {
  const client = setup({
    changes,
    history: async () => page,
    openSession: vi
      .fn<SupportAdapter['openSession']>()
      .mockResolvedValueOnce(session)
      .mockResolvedValueOnce({ ...session, viewerId: 'other' }),
  });

  await client.connect();
  client.setReply('remote-m-1');
  await client.poll();
  await client.connect();
  expect(client.getSnapshot().replyTo).toBeUndefined();
});

it('keeps text through a history retry and blocks a reply whose original is missing', async () => {
  const client = setup({
    changes,
    history: vi
      .fn<SupportAdapter['history']>()
      .mockResolvedValueOnce(page)
      .mockRejectedValueOnce(new Error('Offline'))
      .mockResolvedValueOnce(empty),
  });

  await client.connect();
  client.setDraft('Check me');
  client.setReply('remote-m-1');
  await client.poll();
  await client.connect();
  expect(client.getSnapshot().draft).toBe('');
  await client.history('initial');
  expect(client.getSnapshot()).toMatchObject({
    draft: 'Check me',
    replyTo: { id: 'm-1', state: 'unavailable' },
  });
  expect(client.commit({ text: 'Check me', replyToId: 'm-1' })).toBe(false);
});

it.each([false, true])(
  'resolves a paged reply on reconnect only with access to its original (revoked = %s)',
  async (revoked) => {
    const history = vi
      .fn<SupportAdapter['history']>()
      .mockResolvedValueOnce(page)
      .mockResolvedValueOnce({
        ...empty,
        before: 'older',
        items: [
          record(
            2,
            revoked ? { replyTo: { id: 'm-1', state: 'unavailable' } } : {},
          ),
        ],
      })
      .mockResolvedValueOnce({
        ...empty,
        items: [record(1, { version: 2, body: 'Current' })],
      });
    const client = setup({ changes, history });

    await client.connect();
    client.setReply('remote-m-1');
    client.setDraft('Answer');
    await client.poll();
    await client.connect();
    const unavailable = { id: 'm-1', state: 'unavailable' };

    expect(client.getSnapshot().replyTo).toEqual(unavailable);
    await client.history('older');
    expect(client.getSnapshot().replyTo).toEqual(
      revoked
        ? unavailable
        : {
            id: 'm-1',
            state: 'available',
            author: 'visitor',
            excerpt: 'Current',
          },
    );
    expect(client.commit({ text: 'Answer', replyToId: 'm-1' })).toBe(!revoked);
    client.dispose();
  },
);

it.each(['viewer', 'dialog', 'denied', 'disposed'])(
  'forgets the interrupted draft after a change of access (%s)',
  async (reason) => {
    const next = { ...session };

    if (reason === 'viewer') next.viewerId = 'other';
    if (reason === 'dialog') next.dialogId = 'other';

    const openSession = vi
      .fn<SupportAdapter['openSession']>()
      .mockResolvedValueOnce(session)
      .mockResolvedValueOnce(next)
      .mockResolvedValue(session);
    const history = vi
      .fn<SupportAdapter['history']>()
      .mockResolvedValueOnce(empty)
      .mockResolvedValue(empty);

    if (reason === 'denied') history.mockRejectedValueOnce(denied);

    const client = setup({ changes, openSession, history });

    await client.connect();
    client.setDraft('Private');
    await client.poll();

    if (reason === 'disposed') client.dispose();

    const seen: string[] = [];

    client.subscribe(() => seen.push(client.getSnapshot().draft));
    await client.connect();
    await client.connect();
    expect(seen).not.toContain('Private');
  },
);

it('ignores a stale reconnect and keeps a newer draft', async () => {
  const old = deferred<typeof empty>();
  const history = vi
    .fn<SupportAdapter['history']>()
    .mockResolvedValueOnce(empty)
    .mockReturnValueOnce(old.promise)
    .mockResolvedValueOnce(empty);
  const client = setup({ changes, history });

  await client.connect();
  client.setDraft('Old');
  await client.poll();
  const first = client.connect();

  await Promise.resolve();
  await client.connect();
  client.setDraft('New');
  old.resolve(empty);
  await first;
  expect(client.getSnapshot().draft).toBe('New');
});
