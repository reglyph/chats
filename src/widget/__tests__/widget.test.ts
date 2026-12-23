import { act, fireEvent, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { SupportAdapter, WidgetHandle } from '../types/common.js';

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
  fireEvent.click(ui.getByRole('button', { name: 'Edit without attachments' }));
  expect(field).toHaveValue('Please check');
  expect(ui.queryByText('order.txt')).toBeNull();
  expect(send).toHaveBeenCalledTimes(1);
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

it('does not acknowledge a new arrival from an earlier visibility notification', async () => {
  vi.useFakeTimers();
  vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(300);
  vi.stubGlobal('CSS', { escape: String });
  const notify: (() => void)[] = [];
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
        notify.push(() => callback([{ isIntersecting: true }]));
      }
      observe() {}
      disconnect() {}
    },
  );
  const read = vi.fn();
  const { handle } = mount({
    ...adapter,
    read,
    async changes({ after }) {
      const seq = Number(after);
      const row = { id: after, seq, senderId: 'agent', createdAt, version: 1 };
      return { after: String(seq + 1), items: [{ ...row, body: 'Hello' }] };
    },
  });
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
