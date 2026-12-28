import { expect, it, vi } from 'vitest';
import { Inbox } from '../inbox/Inbox.js';
import type { DialogSummary, InboxAdapter } from '../types/index.js';
import { deferred } from './fixture.js';

const first: DialogSummary = {
  id: 'a',
  title: 'Alex Morgan',
  unreadCount: 1,
  preview: 'Order ready',
};
const second: DialogSummary = { id: 'b', title: 'Guest', unreadCount: 0 };
const expired = { scope: 'session', code: 'SESSION_EXPIRED', retryable: false };

it('skips overlapping polls and only notifies subscribers of changes', async () => {
  const pending = deferred<DialogSummary[]>();
  const dialogs = vi
    .fn<InboxAdapter['dialogs']>()
    .mockResolvedValueOnce([first, second])
    .mockReturnValueOnce(pending.promise)
    .mockResolvedValueOnce([first, { ...second, unreadCount: 2 }])
    .mockResolvedValueOnce([]);
  const inbox = new Inbox({ dialogs });
  const notify = vi.fn();
  const unsubscribe = inbox.subscribe(notify);

  expect(inbox.getSnapshot()).toEqual({ loading: true, items: [] });
  await inbox.refresh();
  const initial = inbox.getSnapshot();
  const polling = inbox.poll();

  await inbox.poll();
  expect(dialogs).toHaveBeenCalledTimes(2);
  pending.resolve([{ ...first }, { ...second }]);
  await polling;
  expect(inbox.getSnapshot()).toBe(initial);
  expect(notify).toHaveBeenCalledOnce();
  await inbox.poll();
  expect(inbox.getSnapshot().items[1].unreadCount).toBe(2);
  expect(notify).toHaveBeenCalledTimes(2);
  unsubscribe();
  await inbox.poll();
  expect(inbox.getSnapshot()).toEqual({ loading: false, items: [] });
  expect(notify).toHaveBeenCalledTimes(2);
});

it.each(['response', 'failure'])(
  'ignores a delayed %s from before a read receipt',
  async (outcome) => {
    const pending = deferred<DialogSummary[]>();
    const read = { ...first, unreadCount: 0 };
    const dialogs = vi
      .fn<InboxAdapter['dialogs']>()
      .mockResolvedValueOnce([first])
      .mockReturnValueOnce(pending.promise)
      .mockResolvedValueOnce([read]);
    const inbox = new Inbox({ dialogs });

    await inbox.refresh();
    const poll = inbox.poll();

    await inbox.refresh();
    expect(dialogs.mock.calls[1][0].signal.aborted).toBe(true);

    if (outcome === 'response') pending.resolve([first]);
    else pending.reject(expired);

    await poll;
    expect(inbox.getSnapshot()).toEqual({ items: [read], loading: false });
  },
);

it('retains the last good list on a transient failure until manual retry', async () => {
  const dialogs = vi
    .fn<InboxAdapter['dialogs']>()
    .mockResolvedValueOnce([first])
    .mockRejectedValueOnce(new Error('private response'))
    .mockResolvedValueOnce([first]);
  const inbox = new Inbox({ dialogs });

  await inbox.refresh();
  await inbox.poll();
  expect(inbox.getSnapshot()).toEqual({
    loading: false,
    items: [first],
    error: { scope: 'operation', code: 'REQUEST_FAILED', retryable: true },
  });
  await inbox.poll();
  expect(dialogs).toHaveBeenCalledTimes(2);
  await inbox.refresh();
  expect(inbox.getSnapshot()).toEqual({ items: [first], loading: false });
});

it('drops revoked previews even when an older response or a transient error arrives', async () => {
  const pending = deferred<DialogSummary[]>();
  const dialogs = vi
    .fn<InboxAdapter['dialogs']>()
    .mockResolvedValueOnce([first, second])
    .mockReturnValueOnce(pending.promise)
    .mockRejectedValueOnce(new Error())
    .mockResolvedValue([first, second]);
  const inbox = new Inbox({ dialogs });

  await inbox.refresh();
  const request = inbox.poll();

  inbox.revoke(first.id);
  expect(inbox.getSnapshot().items).toEqual([second]);
  pending.resolve([{ ...first, preview: 'Revoked' }, second]);
  await request;
  expect(inbox.getSnapshot().items).toEqual([second]);
  await inbox.refresh();
  expect(inbox.getSnapshot().items).toEqual([second]);
  await inbox.refresh();
  expect(inbox.getSnapshot().items).toEqual([second]);
  inbox.dispose();
  await inbox.refresh();
  expect(inbox.getSnapshot().items).toEqual([first, second]);
});

it('clears previews on session expiry and waits for a new session', async () => {
  const dialogs = vi
    .fn<InboxAdapter['dialogs']>()
    .mockResolvedValueOnce([first])
    .mockRejectedValueOnce(expired)
    .mockResolvedValueOnce([second]);
  const inbox = new Inbox({ dialogs });

  await inbox.refresh();
  await inbox.poll();
  await inbox.refresh();
  expect(inbox.getSnapshot()).toEqual({
    items: [],
    loading: false,
    error: expired,
  });
  expect(dialogs).toHaveBeenCalledTimes(2);
  inbox.dispose();
  await inbox.refresh();
  expect(inbox.getSnapshot().items).toEqual([second]);
});

it('preserves rows when paused and clears them on disposal despite late responses', async () => {
  const paused = deferred<DialogSummary[]>();
  const disposed = deferred<DialogSummary[]>();
  const adapter = {
    dialogs: vi
      .fn<InboxAdapter['dialogs']>()
      .mockResolvedValueOnce([first])
      .mockReturnValueOnce(paused.promise)
      .mockReturnValueOnce(disposed.promise)
      .mockResolvedValueOnce([second]),
    dispose: vi.fn(),
  };
  const inbox = new Inbox(adapter);

  await inbox.refresh();
  const polling = inbox.poll();

  inbox.cancel();
  expect(adapter.dialogs.mock.calls[1][0].signal.aborted).toBe(true);
  paused.resolve([]);
  await polling;
  expect(inbox.getSnapshot().items).toEqual([first]);
  const resumed = inbox.refresh();

  inbox.dispose();
  expect(adapter.dialogs.mock.calls[2][0].signal.aborted).toBe(true);
  expect(inbox.getSnapshot().items).toEqual([]);
  expect(adapter.dispose).not.toHaveBeenCalled();
  await inbox.refresh();
  disposed.resolve([first]);
  await resumed;
  expect(inbox.getSnapshot().items).toEqual([second]);
});
