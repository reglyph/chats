import { expect, it, vi } from 'vitest';
import { deferred, empty, record, setup } from './fixture.js';
import { reconcile } from '../messages/reconcile.js';
import type { RemoteMessage, SupportAdapter } from '../types/index.js';

it('orders equal timestamps, merges overlapping versions and never regresses receipts', () => {
  const newest = record(2, { version: 2, delivery: 'seen', body: 'Revised' });
  const rows = reconcile([], [newest, record(1), newest, record(2)], 'visitor');

  expect(rows.map((row) => row.remote?.seq)).toEqual([1, 2]);
  expect(rows[1].message).toMatchObject({ text: 'Revised', delivery: 'seen' });
  const updated = reconcile(
    rows,
    [record(2, { version: 3, delivery: 'sent' })],
    'visitor',
  );

  expect(updated[1].message.delivery).toBe('seen');
});

it.each(['failure', 'response'])(
  'prefers the event to a late POST %s and scopes client IDs by sender',
  async (outcome) => {
    const post = deferred<RemoteMessage>();
    let key = '';
    const client = setup({
      send: ({ clientId }) => {
        key = clientId;

        return post.promise;
      },
      changes: async () => ({
        after: 'new',
        items: [
          record(2, {
            clientId: key,
            version: 2,
            delivery: 'seen',
            body: 'Updated',
          }),
          record(1, { clientId: key, senderId: 'other' }),
        ],
      }),
    });

    await client.connect();
    client.commit({ text: 'Hello' });
    const [optimistic] = client.getSnapshot().rows;

    await client.poll();

    if (outcome === 'response') post.resolve(record(2, { clientId: key }));
    else post.reject(new Error());

    await Promise.resolve();
    await client.poll();
    const rows = client.getSnapshot().rows;

    expect(rows).toHaveLength(2);
    expect(rows[0].message.type).toBe('incoming');
    expect(rows[1].message).toMatchObject({
      id: optimistic.message.id,
      delivery: 'seen',
      text: 'Updated',
    });
  },
);

it('keeps distinct confirmed records when a server reuses the same request key', () => {
  const rows = reconcile(
    [],
    [record(1, { clientId: 'same' }), record(2, { clientId: 'same' })],
    'visitor',
  );

  expect(rows).toHaveLength(2);
});

it('joins an unkeyed event and a delayed POST by server ID without losing a revision', async () => {
  const post = deferred<RemoteMessage>();
  const client = setup({
    send: () => post.promise,
    changes: async () => ({
      after: 'new',
      items: [record(1, { version: 2, delivery: 'seen' })],
    }),
  });

  await client.connect();
  client.commit({ text: 'Hello' });
  const { id } = client.getSnapshot().rows[0].message;

  await client.poll();
  post.resolve(record(1));
  await Promise.resolve();
  const { rows } = client.getSnapshot();

  expect(rows).toHaveLength(1);
  expect(rows[0].message).toMatchObject({ id, delivery: 'seen' });
});

it('retries the original snapshot once and keeps two identical sends separate', async () => {
  const post = deferred<RemoteMessage>();
  const send = vi
    .fn<SupportAdapter['send']>()
    .mockRejectedValueOnce(new Error())
    .mockReturnValueOnce(post.promise)
    .mockImplementationOnce(async ({ clientId }) => record(2, { clientId }));
  const client = setup({ send });

  expect(client.commit({ text: 'offline' })).toBe(false);
  await client.connect();
  expect(client.commit({ text: ' ' })).toBe(false);
  const payload = { text: '  Hello ' };

  client.commit(payload);
  payload.text = 'changed';
  await Promise.resolve();
  const [row] = client.getSnapshot().rows;

  expect(row.message).toMatchObject({ delivery: 'unknown', retryable: true });
  client.setDraft('New draft');
  client.retry(row.message.id);
  client.retry(row.message.id);
  expect(send).toHaveBeenCalledTimes(2);
  expect(send.mock.calls[1][0]).toEqual(send.mock.calls[0][0]);
  expect(send.mock.calls[1][0].text).toBe('  Hello ');
  expect(client.getSnapshot().draft).toBe('New draft');
  client.commit({ text: '  Hello ' });
  expect(send.mock.calls[2][0].clientId).not.toBe(
    send.mock.calls[0][0].clientId,
  );
  post.resolve(record(1, { clientId: send.mock.calls[0][0].clientId }));
  await Promise.resolve();
  expect(client.getSnapshot().rows.map((row) => row.remote?.seq)).toEqual([
    1, 2,
  ]);
});

it.each([true, false])(
  'allows retry after an explicit rejection with idempotentSend=%s',
  async (idempotentSend) => {
    const send = vi
      .fn<SupportAdapter['send']>()
      .mockRejectedValueOnce({
        scope: 'operation',
        code: 'SEND_REJECTED',
        rejected: true,
        retryable: true,
      })
      .mockImplementationOnce(async ({ clientId }) => record(1, { clientId }));
    const client = setup({ idempotentSend, send });

    await client.connect();
    client.commit({ text: 'Hello' });
    await Promise.resolve();
    const [{ message }] = client.getSnapshot().rows;

    expect(message).toMatchObject({ delivery: 'failed', retryable: true });
    client.retry(message.id);
    await Promise.resolve();
    expect(send.mock.calls[1]).toEqual(send.mock.calls[0]);
    expect(client.getSnapshot().rows[0].message.delivery).toBe('sent');
  },
);

it('requires confirmation for an ambiguous non-idempotent send and accepts a history check', async () => {
  const send = vi.fn<SupportAdapter['send']>().mockRejectedValue(new Error());
  const client = setup({
    idempotentSend: false,
    send,
    history: async () =>
      send.mock.calls.length
        ? {
            ...empty,
            items: [record(1, { clientId: send.mock.calls[0][0].clientId })],
          }
        : empty,
  });

  await client.connect();
  client.commit({ text: 'Hello' });
  await Promise.resolve();
  const [{ message }] = client.getSnapshot().rows;

  expect(message.delivery).toBe('unknown');
  client.retry(message.id);
  expect(send).toHaveBeenCalledOnce();
  await client.history('check');
  expect(client.getSnapshot().rows[0].message).toMatchObject({
    id: message.id,
    delivery: 'sent',
  });
});

it('keeps the original dialog alive on a switch and clears only a denied conversation', async () => {
  const post = deferred<RemoteMessage>();
  const client = setup({
    send: () => post.promise,
    changes: async () => {
      throw { scope: 'dialog', code: 'DENIED', retryable: false };
    },
  });

  await client.connect();
  client.commit({ text: 'Hello' });
  const key = client.getSnapshot().rows[0].request!.clientId;

  client.setDraft('Draft A');
  await client.select('b');
  client.setDraft('Draft B');
  post.resolve(record(1, { clientId: key }));
  await Promise.resolve();
  expect(client.getSnapshot()).toMatchObject({ rows: [], draft: 'Draft B' });
  await client.poll();
  expect(client.getSnapshot()).toMatchObject({
    draft: '',
    error: { scope: 'dialog' },
  });
  await client.select('a');
  expect(client.getSnapshot().draft).toBe('Draft A');
  expect(client.getSnapshot().rows[0].message.delivery).toBe('sent');
});

it('aborts all dialogs on revocation and ignores old sessions even when the adapter ignores abort', async () => {
  const old = deferred<RemoteMessage>();
  const send = vi.fn<SupportAdapter['send']>().mockReturnValue(old.promise);
  const dispose = vi.fn();
  const client = setup({
    send,
    dispose,
    changes: async () => {
      throw { scope: 'session', code: 'EXPIRED', retryable: false };
    },
  });
  const notify = vi.fn();
  const unsubscribe = client.subscribe(notify);

  await client.connect();
  client.commit({ text: 'Private' });
  await client.select('b');
  client.setDraft('Also private');
  await client.poll();
  expect(send.mock.calls[0][0].signal.aborted).toBe(true);
  expect(client.getSnapshot()).toMatchObject({
    error: { scope: 'session' },
    draft: '',
    rows: [],
  });
  await client.connect();
  old.resolve(record(1));
  await Promise.resolve();
  expect(client.getSnapshot().rows).toEqual([]);
  unsubscribe();
  notify.mockClear();
  client.dispose();
  expect(notify).not.toHaveBeenCalled();
  expect(dispose).toHaveBeenCalledOnce();
});

it('serializes each page direction, preserves cursors on failure and merges overlapping pages', async () => {
  const older = deferred<Awaited<ReturnType<SupportAdapter['history']>>>();
  const history = vi
    .fn<SupportAdapter['history']>()
    .mockResolvedValueOnce({ ...empty, items: [record(2)], before: 'prev' })
    .mockRejectedValueOnce(new Error())
    .mockReturnValueOnce(older.promise);
  const changes = vi
    .fn<SupportAdapter['changes']>()
    .mockRejectedValueOnce(new Error())
    .mockResolvedValueOnce({ items: [record(3)], after: 'next' })
    .mockResolvedValueOnce(empty);
  const client = setup({ history, changes });

  await client.connect();
  await client.history('older');
  expect(client.getSnapshot().olderError).toBeDefined();
  const loading = client.history('older');

  await client.history('older');
  expect(history).toHaveBeenCalledTimes(3);
  expect(history.mock.calls[2][0].before).toBe('prev');
  await Promise.all([client.poll(), client.poll()]);
  expect(changes).toHaveBeenCalledOnce();
  await client.poll();
  older.resolve({
    items: [record(1), record(2)],
    before: null,
    after: 'ignore',
  });
  await loading;
  await client.poll();
  expect(changes.mock.calls.map(([input]) => input.after)).toEqual([
    'initial',
    'initial',
    'next',
  ]);
  expect(client.getSnapshot().rows.map((row) => row.remote?.seq)).toEqual([
    1, 2, 3,
  ]);
});

it('discards a late history check error when polling has already confirmed the row', async () => {
  const check = deferred<Awaited<ReturnType<SupportAdapter['history']>>>();
  const history = vi
    .fn<SupportAdapter['history']>()
    .mockResolvedValueOnce(empty)
    .mockReturnValueOnce(check.promise);
  const send = vi.fn<SupportAdapter['send']>().mockRejectedValue(new Error());
  const client = setup({
    history,
    send,
    idempotentSend: false,
    changes: async () => ({
      items: [record(1, { clientId: send.mock.calls[0][0].clientId })],
      after: 'next',
    }),
  });

  await client.connect();
  client.commit({ text: 'One' });
  await Promise.resolve();
  const pending = client.history('check');

  await client.poll();
  check.reject({ scope: 'operation', code: 'FORBIDDEN', retryable: false });
  await pending;
  expect(client.getSnapshot().checkError).toBeUndefined();
  expect(client.getSnapshot().updateError).toBeUndefined();
  expect(client.getSnapshot().rows[0].message.delivery).toBe('sent');
});

it('waits for the change cursor to catch up before reading a partial history check', async () => {
  const incoming = Array.from({ length: 31 }, (_, i) =>
    record(i + 1, { senderId: 'agent' }),
  );
  const read = vi.fn<NonNullable<SupportAdapter['read']>>();
  const send = vi.fn<SupportAdapter['send']>().mockRejectedValue(new Error());
  const changes = vi
    .fn<SupportAdapter['changes']>()
    .mockRejectedValueOnce(new Error())
    .mockResolvedValueOnce({ items: incoming.slice(0, 30), after: 'partial' })
    .mockResolvedValueOnce({ items: incoming.slice(30), after: 'updated' });
  const client = setup({
    idempotentSend: false,
    send,
    read,
    changes,
    history: async () => {
      if (!send.mock.calls.length) return empty;

      const saved = record(32, { clientId: send.mock.calls[0][0].clientId });

      return {
        items: [...incoming.slice(2), saved],
        before: 'older',
        after: 'checked',
      };
    },
  });

  await client.connect();
  client.commit({ text: 'Confirmed' });
  await Promise.resolve();
  expect(client.getSnapshot().rows[0].message.delivery).toBe('unknown');
  await client.history('check');
  const { rows } = client.getSnapshot();

  expect(rows).toHaveLength(30);
  expect(rows[29].message.delivery).toBe('sent');
  await client.markRead();
  expect(read).not.toHaveBeenCalled();

  await client.poll();
  await client.markRead();
  expect(read).not.toHaveBeenCalled();
  await client.poll();
  await client.markRead();
  expect(read).not.toHaveBeenCalled();
  const beforeLastEvent = client.getSnapshot().rows;

  await client.poll();
  expect(client.getSnapshot().rows).not.toBe(beforeLastEvent);
  expect(changes.mock.calls.map(([input]) => input.after)).toEqual([
    'initial',
    'initial',
    'partial',
  ]);
  expect(client.getSnapshot().rows).toHaveLength(32);
  expect(client.getSnapshot().unreadCount).toBe(31);
  await client.markRead();
  expect(read.mock.calls.map(([input]) => input.messageId)).toEqual(['m-31']);
  expect(client.getSnapshot().unreadCount).toBe(0);
});

it('excludes revoked incoming rows from unread counts and read receipts', async () => {
  const read = vi.fn<NonNullable<SupportAdapter['read']>>();
  const client = setup({
    read,
    history: async () => ({
      ...empty,
      items: [
        record(1, { senderId: 'agent' }),
        record(2, { senderId: 'agent', unavailable: true }),
      ],
    }),
  });

  await client.connect();
  expect(client.getSnapshot().unreadCount).toBe(1);
  await client.markRead();
  expect(read.mock.calls.map(([input]) => input.messageId)).toEqual(['m-1']);
  expect(client.getSnapshot().unreadCount).toBe(0);
});

it('skips a queued receipt revoked while an earlier read is in flight', async () => {
  const first = deferred<void>();
  const read = vi
    .fn<NonNullable<SupportAdapter['read']>>()
    .mockReturnValueOnce(first.promise)
    .mockResolvedValue(undefined);
  const second = record(2, { senderId: 'agent' });
  const changes = vi
    .fn<SupportAdapter['changes']>()
    .mockResolvedValueOnce({ after: '2', items: [second] })
    .mockResolvedValueOnce({
      after: '3',
      items: [{ ...second, version: 2, unavailable: true }],
    })
    .mockResolvedValueOnce({
      after: '4',
      items: [record(3, { senderId: 'agent' })],
    });
  const client = setup({
    read,
    changes,
    history: async () => ({
      ...empty,
      items: [record(1, { senderId: 'agent' })],
    }),
  });

  await client.connect();
  const pending = client.markRead();

  await client.poll();
  await client.markRead();
  await client.poll();
  first.resolve();
  await pending;
  expect(read).toHaveBeenCalledOnce();
  await client.poll();
  await client.markRead();
  expect(read.mock.calls.map(([input]) => input.messageId)).toEqual([
    'm-1',
    'm-3',
  ]);
  expect(client.getSnapshot().unreadCount).toBe(0);
});

it('advances to a newer visible receipt even when the previous request fails late', async () => {
  const first = deferred<void>();
  const read = vi
    .fn<NonNullable<SupportAdapter['read']>>()
    .mockReturnValueOnce(first.promise)
    .mockResolvedValue(undefined);
  const client = setup({
    read,
    history: async () => ({
      ...empty,
      items: [record(1, { senderId: 'agent' })],
    }),
    changes: async () => ({
      after: '2',
      items: [record(2, { senderId: 'agent' })],
    }),
  });

  await client.connect();
  const pending = client.markRead();

  await client.poll();
  await client.markRead();
  first.reject({
    scope: 'operation',
    code: 'MESSAGE_UNAVAILABLE',
    retryable: false,
  });
  await pending;
  expect(read.mock.calls.map(([input]) => input.messageId)).toEqual([
    'm-1',
    'm-2',
  ]);
  expect(client.getSnapshot().readError).toBeUndefined();
  expect(client.getSnapshot().unreadCount).toBe(0);
});

it.each(['before', 'after'])(
  'clears a read error when the same message is confirmed seen %s the failure',
  async (order) => {
    const held = deferred<void>();
    const read = vi.fn().mockReturnValue(held.promise);
    const incoming = record(1, { senderId: 'agent' });
    const client = setup({
      read,
      history: async () => ({ ...empty, items: [incoming] }),
      changes: async () => ({
        after: 'seen',
        items: [record(1, { senderId: 'agent', version: 2, delivery: 'seen' })],
      }),
    });

    await client.connect();
    const pending = client.markRead();

    if (order === 'before') await client.poll();

    held.reject({ scope: 'operation', code: 'OFFLINE', retryable: true });
    await pending;

    if (order === 'after') {
      expect(client.getSnapshot().readError?.messageId).toBe(incoming.id);
      await client.poll();
    }

    expect(client.getSnapshot().unreadCount).toBe(0);
    expect(client.getSnapshot().readError).toBeUndefined();
    expect(read).toHaveBeenCalledOnce();
  },
);

it('retains the latest visible read target while a previous marker is in flight', async () => {
  const held = deferred<void>();
  const read = vi
    .fn<NonNullable<SupportAdapter['read']>>()
    .mockReturnValueOnce(held.promise)
    .mockResolvedValue(undefined);
  const client = setup({
    read,
    history: async () => ({
      ...empty,
      items: [record(1, { senderId: 'agent' })],
    }),
    changes: async () => ({
      items: [record(2, { senderId: 'agent' }), record(4)],
      after: 'next',
    }),
  });

  await client.connect();
  const first = client.markRead();

  await client.poll();
  expect(client.getSnapshot().unreadCount).toBe(2);
  await client.markRead();
  held.resolve();
  await first;
  expect(client.getSnapshot().unreadCount).toBe(0);
  await client.markRead();
  expect(read.mock.calls.map(([input]) => input.messageId)).toEqual([
    'm-1',
    'm-2',
  ]);
});
