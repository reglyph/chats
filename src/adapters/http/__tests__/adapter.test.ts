// @vitest-environment node
import { afterEach, expect, it, vi } from 'vitest';
import { createSupportAdapter } from '../index.js';

afterEach(() => {
  vi.unstubAllGlobals();
});

it('keeps historical downloads independent of upload rules and rejects active content', async () => {
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json({
        token: 'test',
        dialogId: 'dialog',
        viewerId: 'viewer',
        filePolicy: { accept: ['image/png'], maxBytes: 200 },
      }),
    )
    .mockResolvedValueOnce(
      new Response('previous note', {
        headers: { 'Content-Type': 'text/plain' },
      }),
    )
    .mockResolvedValueOnce(
      new Response('wrong type', { headers: { 'Content-Type': 'text/html' } }),
    );

  vi.stubGlobal('fetch', fetch);
  const adapter = createSupportAdapter('https://chat.example/support');
  const signal = new AbortController().signal;
  const session = await adapter.openSession({ widgetId: 'test', signal });
  const args = { dialogId: session.dialogId, attachmentId: 'file', signal };

  expect((await adapter.download!(args)).type).toBe('text/plain');
  await expect(adapter.download!(args)).rejects.toMatchObject({
    code: 'ATTACHMENT_UNAVAILABLE',
  });
  expect(fetch.mock.calls[0][1].headers.Authorization).toBeUndefined();
  expect(fetch.mock.calls[1][1].headers.Authorization).toBe('Bearer test');
});

it.each([
  ['text/plain; charset=utf-8', true],
  ['text/csv; charset=UTF-8', true],
  ['text/html; charset=utf-8', false],
  ['text/plain-example; charset=utf-8', false],
  ['application/octet-stream; name=text/plain', false],
] as const)(
  'checks the media type of %s independently of parameters',
  async (type, allowed) => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          new Response('hello', { headers: { 'Content-Type': type } }),
        ),
    );
    const adapter = createSupportAdapter('/support');
    const result = adapter.download!({
      dialogId: 'dialog',
      attachmentId: 'file',
      signal: new AbortController().signal,
    });

    if (allowed) expect(await (await result).text()).toBe('hello');
    else
      await expect(result).rejects.toMatchObject({
        code: 'ATTACHMENT_UNAVAILABLE',
      });
  },
);

it('checks message confirmations and preserves changes cursors', async () => {
  const record = {
    id: 'a',
    clientId: 'client',
    senderId: 'agent',
    seq: 1,
    version: 1,
    body: 'hello',
    createdAt: '2026-01-02T03:04:00.000Z',
    delivery: 'sent',
  };
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json({
        viewerId: 'agent',
        dialogId: 'dialog',
        token: 'session',
      }),
    )
    .mockResolvedValueOnce(
      Response.json({ items: [record], before: null, after: '1' }),
    )
    .mockResolvedValueOnce(Response.json({ items: [], after: '2' }))
    .mockResolvedValueOnce(Response.json({ ...record, clientId: 'wrong' }))
    .mockResolvedValueOnce(Response.json(record));

  vi.stubGlobal('fetch', fetch);
  const adapter = createSupportAdapter('/support');
  const signal = new AbortController().signal;

  await adapter.openSession({ widgetId: 'store', signal });
  const args = { dialogId: 'dialog', signal };
  const history = await adapter.history({ ...args, limit: 30 });

  expect(history.items[0].id).toBe('a');
  expect((await adapter.changes({ ...args, after: history.after })).after).toBe(
    '2',
  );
  const payload = { ...args, clientId: 'client', text: 'hello' };

  await expect(adapter.send(payload)).rejects.toMatchObject({
    code: 'INVALID_CONFIRMATION',
  });
  expect((await adapter.send(payload)).id).toBe('a');
});
