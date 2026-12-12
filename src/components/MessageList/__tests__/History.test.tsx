import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { MessageList, type ChatMessage } from '../index.js';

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
