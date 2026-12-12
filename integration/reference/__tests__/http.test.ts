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
      });
      return adapter;
    }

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
  expect(preflight.headers.has('Access-Control-Allow-Credentials')).toBe(false);
  const denied = await fetch(baseUrl + '/session', {
    method: 'POST',
    headers: { Origin: 'https://other.invalid' },
  });
  expect(denied.status).toBe(403);
  expect(denied.headers.has('Access-Control-Allow-Origin')).toBe(false);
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
