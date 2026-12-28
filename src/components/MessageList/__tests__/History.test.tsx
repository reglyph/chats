import { Profiler } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { MessageList, type ChatMessage, type MessageAnchor } from '../index.js';

const first: ChatMessage = {
  id: 'm1',
  type: 'incoming',
  createdAt: '2026-03-04T20:30:00Z',
  author: { id: 'agent', name: 'Alex' },
  text: 'Ready to collect',
};
const pending: ChatMessage = {
  id: 'local',
  type: 'outgoing',
  createdAt: first.createdAt,
  text: 'Tomorrow?',
  delivery: 'failed',
};

it('keeps state controls separate from the loaded conversation and offers scoped retries', () => {
  const initial = vi.fn();
  const older = vi.fn();
  const { rerender } = render(<MessageList messages={[]} loading />);

  expect(screen.getByRole('status')).toHaveTextContent('Loading messages');
  rerender(
    <MessageList messages={[]} error="No connection" onRetryLoad={initial} />,
  );
  expect(screen.getByRole('alert')).toHaveTextContent('No connection');
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
  expect(initial).toHaveBeenCalledOnce();
  expect(screen.getByRole('log')).toHaveFocus();
  rerender(
    <MessageList
      messages={[]}
      renderState={({ state }) => state === 'empty' && 'Say hello'}
    />,
  );
  expect(screen.getByText('Say hello')).toBeVisible();
  rerender(<MessageList messages={[first]} hasOlder loadingOlder />);
  expect(screen.getByRole('status')).toHaveTextContent(
    'Loading older messages',
  );
  rerender(
    <MessageList
      messages={[first]}
      hasOlder
      olderError="Try again"
      onLoadOlder={older}
    />,
  );
  expect(screen.getByText(first.text)).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
  expect(older).toHaveBeenCalledOnce();
});

it.each([true, false])(
  'opens an explicitly requested page and keeps focus on the log (async = %s)',
  (asyncLoad) => {
    const load = vi.fn();
    const view = (messages: ChatMessage[], loadingOlder = false) => (
      <MessageList
        messages={messages}
        hasOlder
        loadingOlder={loadingOlder}
        onLoadOlder={load}
      />
    );
    const { rerender } = render(view([first]));
    const log = screen.getByRole('log');

    Object.defineProperties(log, {
      scrollHeight: { value: 800 },
      clientHeight: { value: 300 },
    });
    log.scrollTop = 500;
    fireEvent.scroll(log);
    const button = screen.getByRole('button', { name: 'Load older messages' });

    button.focus();
    fireEvent.click(button);

    if (asyncLoad) rerender(view([first], true));

    expect(log).toHaveFocus();
    rerender(view([{ ...first, id: 'm0' }, first]));
    expect(log).toHaveFocus();
    expect(log.scrollTop).toBe(0);
    fireEvent.scroll(log);
    expect(load).toHaveBeenCalledOnce();
    log.scrollTop = 50;
    fireEvent.scroll(log);
    log.scrollTop = 0;
    fireEvent.scroll(log);
    expect(load).toHaveBeenCalledTimes(2);
  },
);

it('does not pull focus away from the editor when an older page arrives', () => {
  const load = vi.fn();
  const view = (messages: ChatMessage[], loadingOlder = false) => (
    <>
      <MessageList
        messages={messages}
        hasOlder
        loadingOlder={loadingOlder}
        onLoadOlder={load}
      />
      <input />
    </>
  );
  const { rerender } = render(view([first]));
  const log = screen.getByRole('log');

  Object.defineProperties(log, {
    scrollHeight: { value: 800 },
    clientHeight: { value: 300 },
  });
  log.scrollTop = 500;
  fireEvent.scroll(log);
  fireEvent.click(screen.getByRole('button', { name: 'Load older messages' }));
  rerender(view([first], true));
  const field = screen.getByRole('textbox');

  field.focus();
  rerender(view([{ ...first, id: 'm0' }, first]));
  expect(log.scrollTop).toBeGreaterThan(0);
  expect(field).toHaveFocus();
  log.scrollTop = 0;
  fireEvent.scroll(log);
  expect(load).toHaveBeenCalledTimes(2);
  expect(field).toHaveFocus();
});

it('limits retry to a retryable failure and keeps actions around a custom body', () => {
  const onRetry = vi.fn();
  const check = vi.fn();
  const { rerender } = render(
    <MessageList
      messages={[pending]}
      renderBody={() => <b>Custom content</b>}
      onRetry={onRetry}
      labels={{ retry: 'Send again' }}
    />,
  );

  expect(screen.getByText('Custom content')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Send again' }));
  expect(onRetry).toHaveBeenCalledWith('local');
  rerender(
    <MessageList
      messages={[{ ...pending, retryable: false }]}
      onRetry={onRetry}
    />,
  );
  expect(screen.queryByRole('button')).toBeNull();
  rerender(
    <MessageList
      messages={[{ ...pending, delivery: 'unknown' }]}
      onRetry={onRetry}
      onCheckHistory={check}
    />,
  );
  expect(screen.queryByText('Retry')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Check history' }));
  expect(check).toHaveBeenCalledWith('local');
});

it('requires explicit retry permission for an unconfirmed send', () => {
  const retry = vi.fn();
  const check = vi.fn();
  const uncertain = { ...pending, delivery: 'unknown' } as const;
  const view = (retryable?: boolean) => (
    <MessageList
      messages={[{ ...uncertain, retryable }]}
      onRetry={retry}
      onCheckHistory={check}
    />
  );
  const { rerender } = render(view());

  expect(screen.queryByText('Retry')).toBeNull();
  rerender(view(false));
  expect(screen.queryByText('Retry')).toBeNull();
  rerender(view(true));
  expect(screen.getByText('Confirmation pending')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
  expect(retry).toHaveBeenCalledExactlyOnceWith(pending.id);
  expect(check).not.toHaveBeenCalled();
});

it('groups across page joins using the host day, keeping the previous row and one avatar', () => {
  const dayKey = (iso: string) => iso.slice(0, 10);
  const props = {
    dayKey,
    formatDay: dayKey,
    renderAvatar: () => <span>Profile</span>,
  };
  const { rerender } = render(<MessageList messages={[first]} {...props} />);
  const body = screen.getByText(first.text);
  const older = { ...first, id: 'm0', text: 'Hi' };

  rerender(<MessageList messages={[older, first]} {...props} />);
  expect(screen.getByText(first.text)).toBe(body);
  expect(screen.getAllByText('Profile')).toHaveLength(1);
  rerender(
    <MessageList
      messages={[older, { ...first, separatorBefore: 'New' }]}
      {...props}
    />,
  );
  expect(screen.getAllByText('Profile')).toHaveLength(2);
  expect(screen.getByText('New')).toBeVisible();
  rerender(
    <MessageList
      messages={[
        older,
        first,
        { ...first, id: 'm2', createdAt: '2026-03-05T00:01:00Z' },
        { ...first, id: 'm3', author: { id: 'another', name: 'Sam' } },
        {
          id: 'break',
          type: 'system',
          text: 'Notice',
          createdAt: first.createdAt,
        },
        { ...first, id: 'after' },
      ]}
      {...props}
    />,
  );
  expect(screen.getAllByText('Profile')).toHaveLength(4);
  expect(screen.getByText('2026-03-05')).toBeVisible();
  expect(screen.getByText('Notice')).toBeVisible();
});

it('announces the first server arrival ahead of a local failed send', () => {
  const { container, rerender } = render(<MessageList messages={[pending]} />);

  rerender(<MessageList messages={[first, pending]} />);
  expect(container.querySelector('[aria-live="polite"]')).toHaveTextContent(
    first.text,
  );
  expect(container.querySelector('[data-message-id=m1]')).toHaveAttribute(
    'data-animation',
    'fade',
  );
});

it('commits a correction once when scroll controls are unchanged', () => {
  const commit = vi.fn();
  const view = (row: ChatMessage) => (
    <Profiler id="history" onRender={commit}>
      <MessageList messages={[row]} />
    </Profiler>
  );
  const { rerender } = render(view(first));
  const log = screen.getByRole('log');

  Object.defineProperties(log, {
    scrollHeight: { value: 800 },
    clientHeight: { value: 300 },
  });
  log.scrollTop = 500;
  fireEvent.scroll(log);
  commit.mockClear();
  fireEvent.scroll(log);
  expect(commit).not.toHaveBeenCalled();
  rerender(view({ ...first, text: 'Updated' }));
  expect(log).toHaveTextContent('Updated');
  expect(commit).toHaveBeenCalledOnce();
});

it('respects an upward scroll that races with an incoming message', () => {
  const { rerender } = render(<MessageList messages={[first]} />);
  const log = screen.getByRole('log');
  let height = 800;

  Object.defineProperties(log, {
    scrollHeight: { get: () => height },
    clientHeight: { value: 300 },
  });
  log.scrollTop = 500;
  fireEvent.scroll(log);
  log.scrollTop = 260;
  height += 50;
  rerender(<MessageList messages={[first, { ...first, id: 'new' }]} />);
  expect(log.scrollTop).toBe(260);
  const jump = screen.getByRole('button', { name: 'New messages' });

  expect(jump).toBeVisible();
  log.scrollTop = height - 300;
  fireEvent.scroll(log);
  expect(jump).not.toBeInTheDocument();
});

it('bounds row measurements during scroll and reuses the visible anchor', () => {
  const messages = Array.from({ length: 256 }, (_, i) => ({
    ...first,
    id: String(i),
  }));
  const save = vi.fn();

  render(<MessageList messages={messages} onAnchorChange={save} />);
  const log = screen.getByRole('log');

  Object.defineProperties(log, {
    scrollHeight: { value: 256 * 50 },
    clientHeight: { value: 300 },
  });
  let reads = 0;

  log.querySelectorAll<HTMLElement>('[data-message-id]').forEach((row, i) => {
    vi.spyOn(row, 'getBoundingClientRect').mockImplementation(() => {
      reads++;

      return new DOMRect(0, i * 50 - log.scrollTop, 60, 50);
    });
  });
  log.scrollTop = 12012;
  fireEvent.scroll(log);
  expect(save).toHaveBeenLastCalledWith({ id: '240', offset: -12 });
  expect(reads).toBeLessThan(12);
  reads = 0;
  log.scrollTop += 3;
  fireEvent.scroll(log);
  expect(reads).toBe(1);
});

it('distinguishes identical group messages by author and describes replies with the time', () => {
  const view = (messages: ChatMessage[]) => (
    <MessageList
      messages={messages}
      onReply={vi.fn()}
      formatTime={() => '20:30'}
      labels={{ you: 'Me' }}
    />
  );
  const { container, rerender } = render(view([first]));
  const other = {
    ...first,
    id: 'm2',
    author: { id: 'b', name: 'Eve' },
    text: 'OK',
  };
  const same = { ...first, id: 'm3', text: 'OK' };
  const mine = { ...pending, text: 'OK', delivery: 'sent' as const };

  rerender(view([first, other, same, mine]));
  const live = container.querySelectorAll('[aria-live="polite"] > span');

  expect(Array.from(live, (node) => node.textContent)).toEqual([
    'Eve: OK',
    'Alex: OK',
  ]);
  const buttons = screen.getAllByRole('button', { name: 'Reply' });

  expect(buttons[1]).toHaveAccessibleDescription('Eve 20:30 OK');
  expect(buttons[2]).toHaveAccessibleDescription('Alex 20:30 OK');
  expect(buttons[3]).toHaveAccessibleDescription('Me 20:30 OK');
});

it('announces new arrivals before a failed row without replaying older pages or receipts', () => {
  const { container, rerender } = render(
    <MessageList messages={[first, pending]} />,
  );
  const announcements = container.querySelector('[aria-live="polite"]');

  expect(announcements).toBeEmptyDOMElement();
  const added = { ...first, id: 'new', text: 'Yes' };

  rerender(<MessageList messages={[first, added, pending]} />);
  expect(announcements).toHaveTextContent('Yes');
  rerender(
    <MessageList
      messages={[
        { ...first, id: 'older' },
        first,
        added,
        { ...pending, delivery: 'sent' },
      ]}
    />,
  );
  expect(announcements).toBeEmptyDOMElement();
});

it('restores a saved offset before reporting visibility and falls back when the row disappears', () => {
  const rows = [first];
  const atEnd = vi.fn();
  const save = vi.fn();
  const { rerender } = render(
    <MessageList
      messages={rows}
      initialAnchor={{ id: first.id, offset: -12 }}
      onAtEndChange={atEnd}
      loading
    />,
  );
  const log = screen.getByRole('log');

  Object.defineProperties(log, {
    scrollHeight: { value: 600 },
    clientHeight: { value: 200 },
  });
  const row = log.querySelector<HTMLElement>('[data-message-id]')!;
  const bounds = vi
    .spyOn(row, 'getBoundingClientRect')
    .mockImplementation(() => new DOMRect(0, 100 - log.scrollTop, 60, 40));
  const renderList = () => (
    <MessageList
      messages={rows}
      onAtEndChange={(value) => atEnd(value)}
      onAnchorChange={(value) => save(value)}
    />
  );

  rerender(renderList());
  expect(log.scrollTop).toBe(112);
  expect(atEnd.mock.calls).toEqual([[false]]);
  bounds.mockClear();
  rerender(renderList());
  expect(bounds).not.toHaveBeenCalled();
  log.scrollTop = 118;
  fireEvent.scroll(log);
  fireEvent.scroll(log);
  expect(save.mock.calls).toEqual([[{ id: first.id, offset: -18 }]]);
  rerender(<MessageList messages={[]} onAnchorChange={save} />);
  expect(log.scrollTop).toBe(log.scrollHeight);
  expect(save).toHaveBeenLastCalledWith(undefined);
});

it('preserves a scroll to the top when a receipt arrives before the scroll event', () => {
  const load = vi.fn();
  const list = (message: ChatMessage) => (
    <MessageList messages={[message]} hasOlder onLoadOlder={load} />
  );
  const { rerender } = render(list(pending));
  const log = screen.getByRole('log');

  Object.defineProperties(log, {
    scrollHeight: { value: 800 },
    clientHeight: { value: 300 },
  });
  log.scrollTop = 500;
  fireEvent.scroll(log);
  log.scrollTop = 0;
  rerender(list({ ...pending, delivery: 'sent' }));
  expect(log.scrollTop).toBe(0);
  fireEvent.scroll(log);
  expect(load).toHaveBeenCalledOnce();
});

it('keeps a downward scroll while the saved reading anchor is still at the top', () => {
  const { rerender } = render(<MessageList messages={[first]} />);
  const log = screen.getByRole('log');

  Object.defineProperties(log, {
    scrollHeight: { value: 800 },
    clientHeight: { value: 300 },
  });
  const row = log.querySelector<HTMLElement>('[data-message-id]')!;

  vi.spyOn(row, 'getBoundingClientRect').mockImplementation(
    () => new DOMRect(0, -log.scrollTop, 60, 200),
  );
  fireEvent.scroll(log);
  log.scrollTop = 137;
  rerender(<MessageList messages={[{ ...first }]} withScrollbar={false} />);
  expect(log.scrollTop).toBe(137);
  fireEvent.scroll(log);
});

it('keeps the end visible after a temporary clamp while photos load', () => {
  const { rerender } = render(<MessageList messages={[first]} />);
  const log = screen.getByRole('log');
  let height = 800;

  Object.defineProperties(log, {
    scrollHeight: { get: () => height },
    clientHeight: { value: 300 },
  });
  log.scrollTop = 500;
  fireEvent.scroll(log);
  log.scrollTop = 420;
  height = 1000;
  rerender(<MessageList messages={[{ ...first }]} />);
  expect(log.scrollTop).toBe(height);
});

it('discards the stale browser scroll position when a collapsed chat reopens', () => {
  const atEnd = vi.fn();
  const { rerender } = render(
    <MessageList messages={[first]} onAtEndChange={atEnd} />,
  );
  const log = screen.getByRole('log');
  let height = 300;

  Object.defineProperties(log, {
    scrollHeight: { get: () => (height ? 800 : 0) },
    clientHeight: { get: () => height },
  });
  log.scrollTop = 500;
  fireEvent.scroll(log);
  height = 0;
  rerender(
    <MessageList
      messages={[first, { ...first, id: 'm2' }]}
      onAtEndChange={atEnd}
    />,
  );
  height = 210;
  fireEvent.scroll(log);
  expect(log.scrollTop).toBe(log.scrollHeight);
  expect(atEnd.mock.calls).toEqual([[true]]);
});

it('keeps the new messages shortcut across scrolling, collapse and dialog switches until reaching the end', () => {
  let saved: MessageAnchor | undefined;
  const save = vi.fn((value: MessageAnchor | undefined) => {
    saved = value && Object.freeze(value);
  });
  let height = 200;

  function measure() {
    const log = screen.getByRole('log');

    Object.defineProperties(log, {
      scrollHeight: { value: 600 },
      clientHeight: { get: () => height },
    });
    const row = log.querySelector<HTMLElement>('[data-message-id]')!;

    vi.spyOn(row, 'getBoundingClientRect').mockImplementation(
      () => new DOMRect(0, 100 - log.scrollTop, 60, 40),
    );

    return log;
  }

  const { rerender } = render(
    <MessageList key="a" messages={[first]} onAnchorChange={save} />,
  );
  const log = measure();

  log.scrollTop = 112;
  fireEvent.scroll(log);
  expect(saved).toEqual({ id: first.id, offset: -12 });
  const rows = [first, { ...first, id: 'm2', text: 'New arrival' }];
  const chat = (loading = false) => (
    <MessageList
      key="a"
      messages={rows}
      initialAnchor={saved}
      onAnchorChange={save}
      loading={loading}
    />
  );

  rerender(chat());
  expect(saved).toEqual({ id: first.id, offset: -12, hasNewMessages: true });
  log.scrollTop = 118;
  fireEvent.scroll(log);
  height = 0;
  log.scrollTop = 0;
  fireEvent.scroll(log);
  expect(saved).toEqual({ id: first.id, offset: -18, hasNewMessages: true });
  rerender(<MessageList key="b" messages={[]} />);
  expect(screen.queryByText('New messages')).toBeNull();
  height = 200;
  rerender(chat(true));
  const restored = measure();

  rerender(chat());
  expect(restored.scrollTop).toBe(118);
  expect(save).toHaveBeenCalledTimes(3);
  fireEvent.click(screen.getByRole('button', { name: 'New messages' }));
  expect(saved).toBeUndefined();
  expect(screen.queryByText('New messages')).toBeNull();
});

it.each([
  { hidden: true },
  { 'aria-hidden': true },
  { 'aria-hidden': 'true' },
] as const)(
  'hides the jump action and announcements alongside a hidden log %j',
  (visibility) => {
    const { container, rerender } = render(<MessageList messages={[first]} />);
    const log = screen.getByRole('log');

    Object.defineProperties(log, {
      scrollHeight: { value: 600 },
      clientHeight: { value: 200 },
    });
    fireEvent.scroll(log);
    const messages = [first, { ...first, id: 'm2', text: 'New arrival' }];

    rerender(<MessageList messages={messages} {...visibility} />);
    const live = container.querySelector('[aria-live="polite"]');

    expect(live).not.toBeVisible();
    expect(screen.queryByRole('button')).toBeNull();
    rerender(<MessageList messages={messages} aria-hidden="false" />);
    expect(live).toBeVisible();
    expect(screen.getByRole('button', { name: 'New messages' })).toBeVisible();
  },
);

it('lets the host cancel upward pagination and exposes a single keyboard shortcut', () => {
  const load = vi.fn();
  const { rerender } = render(
    <MessageList
      messages={[first]}
      hasOlder
      onLoadOlder={load}
      onScroll={(event) => event.preventDefault()}
    />,
  );
  const log = screen.getByRole('log');

  Object.defineProperties(log, {
    scrollHeight: { value: 600 },
    clientHeight: { value: 200 },
  });
  fireEvent.scroll(log);
  expect(load).not.toHaveBeenCalled();
  rerender(<MessageList messages={[first]} hasOlder onLoadOlder={load} />);
  log.scrollTop = 0;
  fireEvent.scroll(log);
  expect(load).toHaveBeenCalledOnce();
  rerender(
    <MessageList
      messages={[first, { ...first, id: '2' }, { ...first, id: '3' }]}
    />,
  );
  fireEvent.click(screen.getByRole('button', { name: 'New messages' }));
  expect(log).toHaveFocus();
  expect(screen.queryByText('New messages')).not.toBeInTheDocument();
});
