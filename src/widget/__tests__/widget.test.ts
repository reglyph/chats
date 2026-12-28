import { act, fireEvent, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { SupportAdapter, WidgetHandle } from '../types/common.js';
import { deferred } from '../../client/__tests__/fixture.js';

let tag: HTMLScriptElement;
const createdAt = '2026-12-01T10:15:00Z';
const adapter: SupportAdapter = {
  idempotentSend: false,
  async openSession() {
    return { viewerId: 'v', dialogId: 'a' };
  },
  async history() {
    return { items: [], before: null, after: '1' };
  },
  async changes({ after }) {
    return { items: [], after };
  },
  async send({ text, clientId }) {
    return {
      id: '1',
      clientId,
      seq: 1,
      version: 1,
      senderId: 'v',
      body: text,
      createdAt,
    };
  },
};

beforeEach(async () => {
  vi.resetModules();
  vi.stubGlobal('__REGLYPH_WIDGET_VERSION__', 'test');
  tag = document.createElement('script');
  tag.dataset.auto = 'false';
  tag.nonce = 'allowed';
  vi.spyOn(document, 'currentScript', 'get').mockReturnValue(tag);
  await import('../index.js');
});

afterEach(() => {
  act(() => window.ReglyphChats?.get('store')?.destroy());
  delete window.ReglyphChats;
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function mount(source: SupportAdapter) {
  const options = { widgetId: 'store', adapter: source };
  let handle!: WidgetHandle;

  act(() => {
    handle = window.ReglyphChats!.mount(options);
  });
  const shadow = document.querySelector('[data-rg-widget]')!.shadowRoot!;
  const ui = within(shadow.querySelector('div')!);

  return { handle, shadow, ui };
}

it('defers session creation and limits updates to appearance', async () => {
  const registry = window.ReglyphChats!;

  expect(registry.version).toBe('test');
  expect(document.querySelector('[data-rg-widget]')).toBeNull();
  const openSession = vi.fn(adapter.openSession);
  const dispose = vi.fn();
  const source = { ...adapter, openSession, dispose };
  const { handle, shadow, ui } = mount(source);

  expect(shadow.querySelector('style')!.nonce).toBe('allowed');
  expect(registry.mount({ widgetId: 'store', adapter: source })).toBe(handle);
  expect(() => registry.mount({ widgetId: 'store', api: '/api' })).toThrow(
    'INSTANCE_CONFLICT',
  );
  expect(() => handle.update({ api: '/private' } as object)).toThrow(
    'INVALID_APPEARANCE',
  );
  expect(openSession).not.toHaveBeenCalled();
  await act(async () => handle.open());
  const input = ui.getByRole('textbox');

  fireEvent.change(input, { target: { value: 'My question' } });
  act(() => handle.update({ theme: 'dark', labels: { send: 'Post' } }));
  expect(input).toHaveValue('My question');
  await act(async () => {
    ui.getByRole('button', { name: 'Post' }).click();
  });
  expect(ui.getByRole('log')).toHaveTextContent('My question');
  expect(ui.getByRole('log')).toHaveTextContent('Sent');
  act(() => handle.close());
  await act(async () => handle.open());
  expect(openSession).toHaveBeenCalledTimes(1);
  act(() => handle.destroy());
  handle.destroy();
  handle.open();
  expect(dispose).toHaveBeenCalledTimes(1);
  expect(registry.get('store')).toBeUndefined();
  expect(shadow.host.isConnected).toBe(false);
});

const offline = { scope: 'operation', code: 'OFFLINE', retryable: true };

it('checks history without repeating an uncertain non-idempotent send', async () => {
  const send = vi.fn(adapter.send).mockRejectedValue(offline);
  const history = vi.fn(adapter.history);
  const { handle, ui } = mount({ ...adapter, history, send });

  await act(async () => handle.open());
  const field = ui.getByRole('textbox');

  fireEvent.change(field, { target: { value: 'Order status' } });
  await act(async () => ui.getByRole('button', { name: 'Send' }).click());
  expect(ui.getByRole('log')).toHaveTextContent('Confirmation pending');
  expect(ui.queryByRole('button', { name: 'Retry' })).toBeNull();
  fireEvent.change(field, { target: { value: 'Next message' } });
  const saved = await adapter.send(send.mock.calls[0][0]);

  history.mockRejectedValueOnce(offline).mockResolvedValueOnce({
    items: [saved],
    before: null,
    after: '2',
  });
  const check = () => ui.getByRole('button', { name: 'Check history' }).click();

  await act(async () => check());
  expect(ui.getByRole('alert')).toHaveTextContent('Could not check history');
  await act(async () => check());
  expect(ui.queryByRole('alert')).toBeNull();
  expect(ui.getByRole('log')).toHaveTextContent('Sent');
  expect(ui.getAllByText('Order status')).toHaveLength(1);
  expect(send).toHaveBeenCalledTimes(1);
  expect(field).toHaveValue('Next message');
});

it('retries one upload and recovers the caption when the file is revoked', async () => {
  const upload = vi.fn().mockRejectedValueOnce(offline).mockResolvedValue({
    id: 'file-1',
    kind: 'file',
    name: 'order.txt',
    size: 2,
  });
  const send = vi.fn(adapter.send).mockRejectedValue({
    scope: 'resource',
    code: 'DENIED',
    retryable: false,
    rejected: true,
  });
  const { handle, ui, shadow } = mount({
    ...adapter,
    send,
    upload,
    async openSession() {
      return {
        viewerId: 'v',
        dialogId: 'a',
        filePolicy: { accept: ['text/plain'], maxBytes: 16 },
      };
    },
  });

  await act(async () => handle.open());
  const field = ui.getByRole('textbox');
  const picker = shadow.querySelector<HTMLInputElement>('input[type=file]')!;

  expect(picker.multiple).toBe(false);
  fireEvent.change(field, { target: { value: 'Please check' } });
  const file = new File(['ok'], 'order.txt', { type: 'text/plain' });

  await act(async () => {
    fireEvent.change(picker, { target: { files: [file] } });
  });
  const submit = ui.getByRole('button', { name: 'Send' });

  expect(submit).toBeDisabled();
  expect(ui.getByText(/Upload failed/)).toBeInTheDocument();
  await act(async () =>
    ui.getByRole('button', { name: /Retry upload/ }).click(),
  );
  expect(upload).toHaveBeenCalledTimes(2);
  expect(submit).toBeEnabled();
  await act(async () => submit.click());
  expect(send.mock.calls[0][0]).toMatchObject({
    attachmentId: 'file-1',
    text: 'Please check',
  });
  const edit = ui.getByRole('button', { name: 'Edit without attachments' });

  expect(edit).toBeEnabled();
  fireEvent.change(field, { target: { value: 'New caption' } });
  expect(edit).toBeDisabled();
  fireEvent.change(field, { target: { value: '' } });
  expect(edit).toBeEnabled();
  fireEvent.click(edit);
  expect(shadow.activeElement).toBe(field);
  expect(field).toHaveValue('Please check');
  expect(ui.queryByText('order.txt')).toBeNull();
  expect(send).toHaveBeenCalledTimes(1);
});

function observeVisibility() {
  const notify: ((visible?: boolean) => void)[] = [];

  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
        notify.push((isIntersecting = true) => callback([{ isIntersecting }]));
      }

      observe() {}

      disconnect() {}
    },
  );

  return notify;
}

it('requests a protected preview only while the photo is visible', async () => {
  const download = vi.fn().mockRejectedValue(offline);
  const notify = observeVisibility();
  const photo = { id: 'p', kind: 'image' as const, size: 5, name: 'photo.png' };
  const { handle } = mount({
    ...adapter,
    download,
    history: async () => ({
      items: [
        {
          id: 'm',
          seq: 1,
          version: 1,
          body: '',
          senderId: 'v',
          createdAt,
          attachment: photo,
        },
      ],
      before: null,
      after: '1',
    }),
  });

  await act(async () => handle.open());
  await act(async () => notify[0](false));
  expect(download).not.toHaveBeenCalled();
  act(() => handle.close());
  await act(async () => notify[0]());
  expect(download).not.toHaveBeenCalled();
  await act(async () => handle.open());
  await act(async () => notify[1]());
  expect(download).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ attachmentId: 'p' }),
  );
});

async function queuePreviews(sharePhoto = false) {
  const notify = observeVisibility();
  const held = deferred<Blob>();
  const download = vi
    .fn<NonNullable<SupportAdapter['download']>>()
    .mockReturnValueOnce(held.promise)
    .mockReturnValueOnce(held.promise)
    .mockReturnValueOnce(held.promise)
    .mockRejectedValue(offline);
  const photos = Array.from({ length: 6 }, (_, index) => ({
    id: String(index),
    kind: 'image' as const,
    name: index + '.png',
    size: 5,
  }));
  const pdf = { id: 'doc', kind: 'file' as const, size: 5, name: 'order.pdf' };
  const last = sharePhoto ? [photos[3], pdf] : [pdf];
  const view = mount({
    ...adapter,
    download,
    history: async () => ({
      items: [photos.slice(0, 3), photos.slice(3), last].map(
        (attachments, i) => ({
          id: 'm' + i,
          seq: i + 1,
          version: 1,
          body: '',
          senderId: 'v',
          createdAt,
          attachments,
        }),
      ),
      before: null,
      after: '3',
    }),
  });

  await act(async () => view.handle.open());
  act(() => notify.forEach((show) => show()));
  const requested = () =>
    download.mock.calls.map(([input]) => input.attachmentId);

  expect(requested()).toEqual(['0', '1', '2']);
  const finish = () => act(async () => held.reject(offline));

  return { ...view, notify, requested, finish };
}

it('waits for fresh visibility before resuming queued previews after minimize', async () => {
  const { handle, notify, requested, finish } = await queuePreviews();

  act(() => handle.close());
  await finish();
  expect(requested()).toHaveLength(3);
  await act(async () => handle.open());
  expect(requested()).toHaveLength(3);
  await act(async () => notify[6]());
  expect(requested()).toEqual(['0', '1', '2', '3']);
});

it('rechecks tab visibility before starting a queued preview', async () => {
  const { requested, finish } = await queuePreviews();

  vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
  await finish();
  expect(requested()).toHaveLength(3);
});

it('loads a shared preview once when another copy is still visible', async () => {
  const { notify, requested, finish } = await queuePreviews(true);

  act(() => notify[3](false));
  await finish();
  expect(requested()).toEqual(['0', '1', '2', '3', '4', '5']);
});

it('prioritizes a selected document and skips previews scrolled out of view', async () => {
  const { ui, notify, requested, finish } = await queuePreviews();

  act(() => notify[4](false));
  fireEvent.click(ui.getByRole('button', { name: /Load file order.pdf/ }));
  await finish();
  expect(requested()).toEqual(['0', '1', '2', 'doc', '3', '5']);
  await act(async () => notify[4]());
  expect(requested()).toEqual(['0', '1', '2', 'doc', '3', '5', '4']);
});

it('loads protected documents only on request, including arrivals while minimized', async () => {
  vi.useFakeTimers();
  const file = (id: string) => ({
    id,
    kind: 'file' as const,
    size: 5,
    name: id + '.pdf',
  });
  const message = (seq: number) => ({
    id: String(seq),
    seq,
    version: 1,
    body: '',
    senderId: 'v',
    createdAt,
    attachments: [file('a' + seq), file('b' + seq), file('c' + seq)],
  });
  const items = Array.from({ length: 30 }, (_, i) => message(i + 1));
  const download = vi
    .fn()
    .mockRejectedValueOnce(offline)
    .mockResolvedValue(new Blob(['hello']));
  const revoke = vi.fn();

  vi.stubGlobal(
    'URL',
    class extends URL {
      static createObjectURL = () => 'blob:https://example.org/pdf';
      static revokeObjectURL = revoke;
    },
  );
  const changes = vi.fn(adapter.changes);
  const { handle, ui, shadow } = mount({
    ...adapter,
    download,
    changes,
    history: async () => ({ items, before: null, after: '30' }),
  });

  await act(async () => handle.open());
  expect(download).not.toHaveBeenCalled();
  act(() => handle.close());
  changes.mockResolvedValueOnce({ after: '31', items: [message(31)] });
  await act(async () => {
    await vi.advanceTimersByTimeAsync(1200);
  });
  await act(async () => handle.open());
  expect(download).not.toHaveBeenCalled();
  const load = ui.getByRole('button', { name: /Load file a31.pdf/ });

  load.focus();
  await act(async () => load.click());
  expect(download).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ attachmentId: 'a31' }),
  );
  const retry = ui.getByRole('button', { name: /Retry download a31.pdf/ });

  expect(shadow.activeElement).toBe(retry);
  await act(async () => retry.click());
  expect(shadow.activeElement).toBe(
    ui.getByRole('link', { name: 'Open a31.pdf' }),
  );
  expect(ui.getByRole('link', { name: 'Download a31.pdf' })).toHaveAttribute(
    'download',
    'a31.pdf',
  );
  expect(download).toHaveBeenCalledTimes(2);
  act(() => handle.destroy());
  expect(revoke).toHaveBeenCalledExactlyOnceWith(
    'blob:https://example.org/pdf',
  );
});

it('retries history inside the session and starts a fresh session after expiry', async () => {
  const openSession = vi.fn(adapter.openSession);
  const history = vi
    .fn(adapter.history)
    .mockRejectedValueOnce(offline)
    .mockRejectedValueOnce({
      scope: 'session',
      code: 'EXPIRED',
      retryable: false,
    });
  const { handle, ui } = mount({ ...adapter, openSession, history });

  await act(async () => handle.open());
  expect(ui.getByRole('textbox')).toBeDisabled();
  expect(ui.getByText('Could not load messages.')).toBeInTheDocument();
  await act(async () => ui.getByRole('button', { name: 'Retry' }).click());
  expect(openSession).toHaveBeenCalledTimes(1);
  expect(ui.getByText('Session expired.')).toBeInTheDocument();
  await act(async () => ui.getByRole('button', { name: 'Reconnect' }).click());
  expect(openSession).toHaveBeenCalledTimes(2);
  expect(ui.getByRole('textbox')).toBeEnabled();
});

it('pauses polls when hidden and backs off twice before requiring manual recovery', async () => {
  vi.useFakeTimers();
  const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
  const changes = vi.fn(adapter.changes).mockRejectedValue(offline);
  const { handle, ui } = mount({ ...adapter, changes });

  await act(async () => handle.open());
  expect(changes).not.toHaveBeenCalled();

  const setHidden = async (value: boolean) => {
    hidden.mockReturnValue(value);
    await act(async () => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
  };

  await setHidden(false);
  expect(changes).toHaveBeenCalledTimes(1);
  expect(ui.getByRole('alert')).toHaveTextContent('Updates paused.');
  await setHidden(true);
  await act(async () => {
    await vi.advanceTimersByTimeAsync(5000);
  });
  expect(changes).toHaveBeenCalledTimes(1);
  await setHidden(false);

  for (const delay of [2400, 4800, 60000]) {
    await act(async () => {
      await vi.advanceTimersByTimeAsync(delay);
    });
  }

  expect(changes).toHaveBeenCalledTimes(3);
  changes.mockImplementation(adapter.changes);
  await act(async () => {
    ui.getByRole('button', { name: 'Retry' }).click();
  });
  expect(ui.queryByRole('alert')).toBeNull();
  act(() => handle.destroy());
  expect(vi.getTimerCount()).toBe(0);
});

function mountWithReceipts() {
  vi.useFakeTimers();
  vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(300);
  vi.stubGlobal('CSS', { escape: String });
  const notify = observeVisibility();
  const read = vi.fn();
  const changes = vi.fn<SupportAdapter['changes']>(async ({ after }) => {
    const seq = Number(after);
    const row = { id: after, seq, senderId: 'agent', createdAt, version: 1 };

    return { after: String(seq + 1), items: [{ ...row, body: 'Hello' }] };
  });
  const view = mount({ ...adapter, read, changes });

  return { ...view, read, changes, notify };
}

it('removes the retry action when events confirm the failed read', async () => {
  const { handle, ui, read, changes, notify } = mountWithReceipts();

  read.mockRejectedValueOnce(offline);
  await act(async () => handle.open());
  await act(async () => notify[0]());
  expect(ui.getByRole('button', { name: 'Retry' })).toBeVisible();
  changes.mockResolvedValueOnce({
    after: '3',
    items: [
      {
        id: '1',
        seq: 1,
        version: 2,
        senderId: 'agent',
        createdAt,
        body: 'Hello',
        delivery: 'seen',
      },
    ],
  });
  await act(async () => {
    await vi.advanceTimersByTimeAsync(1200);
  });
  expect(ui.queryByRole('alert')).toBeNull();
  expect(ui.queryByRole('button', { name: 'Retry' })).toBeNull();
  expect(read).toHaveBeenCalledOnce();
});

it('resumes receipts only when a new message is visible after a permanent read failure', async () => {
  const { handle, ui, read, notify } = mountWithReceipts();

  read.mockRejectedValueOnce({
    scope: 'operation',
    code: 'MESSAGE_UNAVAILABLE',
    retryable: false,
  });
  await act(async () => handle.open());
  await act(async () => notify[0]());
  expect(ui.getByRole('alert')).toHaveTextContent('Could not mark as read.');
  expect(ui.queryByRole('button', { name: 'Retry' })).toBeNull();
  await act(async () => {
    await vi.advanceTimersByTimeAsync(1200);
  });
  expect(read).toHaveBeenCalledOnce();
  await act(async () => notify[1]());
  expect(read).toHaveBeenLastCalledWith(
    expect.objectContaining({ messageId: '2' }),
  );
  expect(ui.queryByRole('alert')).toBeNull();
});

it('does not acknowledge a new arrival from an earlier visibility notification', async () => {
  const { handle, read, notify } = mountWithReceipts();

  await act(async () => handle.open());
  await act(async () => {
    await vi.advanceTimersByTimeAsync(1200);
  });
  await act(async () => notify[0]());
  expect(read).not.toHaveBeenCalled();
  await act(async () => notify[1]());
  expect(read).toHaveBeenCalledWith(
    expect.objectContaining({ messageId: '2' }),
  );
});

it('rejects a conflicting global without replacing it or printing the configuration', async () => {
  const logger = vi.spyOn(console, 'error').mockImplementation(() => {});
  const registry = window.ReglyphChats;

  tag.dataset.api = '/secret';
  vi.stubGlobal('__REGLYPH_WIDGET_VERSION__', 'incompatible');
  vi.resetModules();
  await import('../index.js');
  expect(logger).toHaveBeenCalledWith('[ReglyphChats] INCOMPATIBLE_GLOBAL');
  expect(window.ReglyphChats).toBe(registry);
});
