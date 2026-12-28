import { fireEvent, render, screen } from '@testing-library/react';
import { createRef, StrictMode } from 'react';
import { expect, it, vi } from 'vitest';
import { MessageList, type ChatMessage } from '../index.js';

const entry: ChatMessage = {
  id: '1',
  type: 'incoming',
  text: 'Order placed',
  createdAt: '2026-01-03T19:24:00+05:00',
  author: { id: 'support', name: 'Taylor' },
};

it('preserves the author, accessible status and timestamp around a custom body', () => {
  const ref = createRef<HTMLDivElement>();

  render(
    <MessageList
      ref={ref}
      messages={[entry]}
      aria-label="Support"
      className="shop"
      renderBody={({ message }) => <strong>Order #{message.id}</strong>}
      renderMeta={({ defaultNode }) => (
        <>
          {defaultNode} <span>Delivered</span>
        </>
      )}
      formatTime={(timestamp) =>
        timestamp === entry.createdAt ? '7:24 PM' : null
      }
    />,
  );
  expect(screen.getByRole('log', { name: 'Support' })).toBe(ref.current);
  expect(ref.current).toHaveClass('rg-message-list', 'shop');
  expect(screen.queryByText(entry.text)).toBeNull();
  expect(screen.getByText('Order #1')).toBeInTheDocument();
  expect(screen.getByText('Taylor')).toBeInTheDocument();
  expect(screen.getByText('7:24 PM')).toHaveAttribute(
    'datetime',
    entry.createdAt,
  );
  expect(screen.getByText('Delivered')).toBeInTheDocument();
});

it('skips unchanged history on parent edits and observes renderer changes in StrictMode', () => {
  const messages = Array.from({ length: 500 }, (_, i) => ({
    ...entry,
    id: String(i),
  }));
  const body = vi.fn(() => 'Original');
  const list = (renderBody = body) => (
    <StrictMode>
      <MessageList messages={messages} renderBody={renderBody} />
    </StrictMode>
  );
  const { rerender } = render(list());

  expect(screen.getAllByText('Original')).toHaveLength(500);
  body.mockClear();

  for (let i = 0; i < 30; i++) rerender(list());

  expect(body.mock.calls.length).toBe(0);
  rerender(list(vi.fn(() => 'Updated')));
  expect(screen.getAllByText('Updated')).toHaveLength(500);
});

it('reuses calendar keys across prepends but invalidates them for a new formatter', () => {
  const second = { ...entry, id: 'second' };
  const dayKey = vi.fn((date: string) => date.slice(0, 10));
  const { rerender } = render(
    <MessageList messages={[second]} dayKey={dayKey} />,
  );

  rerender(<MessageList messages={[entry, second]} dayKey={dayKey} />);
  expect(dayKey).toHaveBeenCalledTimes(2);
  const next = vi.fn(() => 'next');

  rerender(<MessageList messages={[entry, second]} dayKey={next} />);
  expect(next).toHaveBeenCalledTimes(2);
});

it('updates inline body renderers without reformatting timestamps or day separators', () => {
  const messages = [entry];
  const formatTime = vi.fn(() => '12:34');
  const formatDay = vi.fn(() => 'Monday');
  const view = (content: string, day = formatDay) => (
    <MessageList
      messages={messages}
      formatTime={formatTime}
      dateSeparators="date"
      formatDay={day}
      renderBody={() => content}
    />
  );
  const { rerender } = render(view('Before'));

  rerender(view('After'));
  expect(screen.getByText('After')).toBeVisible();
  expect(formatTime).toHaveBeenCalledOnce();
  expect(formatDay).toHaveBeenCalledOnce();
  rerender(
    view(
      'Again',
      vi.fn(() => 'Tuesday'),
    ),
  );
  expect(screen.getByText('Tuesday')).toBeVisible();
  expect(screen.getByText('Again')).toBeVisible();
  expect(formatTime).toHaveBeenCalledOnce();
});

it('renders only the changed receipt or appended body, including in an existing group', () => {
  const rows: ChatMessage[] = Array.from({ length: 250 }, (_, i) => ({
    ...entry,
    id: String(i),
    type: 'outgoing',
    delivery: 'sent',
  }));
  const body = vi.fn(() => null);
  const show = (messages: ChatMessage[]) => (
    <MessageList messages={messages} renderBody={body} />
  );
  const { rerender } = render(show(rows));

  body.mockClear();
  const changed = rows.slice();

  changed[13] = { ...entry, id: '13', type: 'outgoing', delivery: 'seen' };
  rerender(show(changed));
  expect(body).toHaveBeenCalledTimes(1);
  body.mockClear();
  rerender(show([...changed, { ...entry, id: 'last', type: 'outgoing' }]));
  expect(body).toHaveBeenCalledTimes(1);
});

it('only passes current rows to a replacement renderer after a deletion', () => {
  const second = { ...entry, id: '2', text: 'Order shipped' };
  const { rerender } = render(<MessageList messages={[entry, second]} />);
  const log = screen.getByRole('log');
  const rendered = new Set<string>();

  rerender(
    <MessageList
      messages={[second]}
      renderBody={({ message }) => {
        rendered.add(message.id);

        return message.text;
      }}
    />,
  );
  expect(rendered).toEqual(new Set([second.id]));
  expect(log).toHaveTextContent(second.text);

  const renderBody = vi.fn(() => 'Unexpected row');

  rerender(<MessageList messages={[]} renderBody={renderBody} />);
  expect(renderBody).not.toHaveBeenCalled();
  expect(screen.getByRole('log')).toBe(log);
  expect(log).toHaveTextContent('No messages yet');
});

it('keeps stable rows on prepend and can wrap or replace the entire message', () => {
  const { rerender } = render(
    <MessageList
      messages={[entry]}
      renderMessage={({ defaultNode }) => <article>{defaultNode}</article>}
    />,
  );
  const row = screen.getByRole('article').parentElement;
  const localTime = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(entry.createdAt));

  expect(screen.getByText(localTime)).toBeInTheDocument();
  rerender(
    <MessageList
      messages={[
        {
          id: '0',
          type: 'system',
          text: 'Yesterday',
          createdAt: entry.createdAt,
        },
        entry,
      ]}
      renderMessage={({ message, defaultNode }) =>
        message.id === '1' ? <div>New body</div> : defaultNode
      }
    />,
  );
  expect(screen.getByText('New body').parentElement).toBe(row);
  expect(screen.getByText('Yesterday')).toBeInTheDocument();
  expect(screen.queryByText(localTime)).toBeNull();
});

it('follows incoming rows within 48px of the end and always shows a new outgoing row', () => {
  const onScroll = vi.fn();
  const { rerender } = render(
    <MessageList messages={[]} onScroll={onScroll} />,
  );
  const log = screen.getByRole('log');

  Object.defineProperties(log, {
    scrollHeight: { value: 500 },
    clientHeight: { value: 200 },
  });
  log.scrollTop = 251;
  fireEvent.scroll(log);
  expect(onScroll).toHaveBeenCalledOnce();
  const messages = [entry];

  rerender(<MessageList messages={messages} />);
  expect(log.scrollTop).toBe(251);

  log.scrollTop = 252;
  fireEvent.scroll(log);
  rerender(<MessageList messages={[entry, { ...entry, id: '2' }]} />);
  expect(log.scrollTop).toBe(500);

  log.scrollTop = 50;
  fireEvent.scroll(log);
  rerender(
    <MessageList messages={[entry, { ...entry, id: '3', type: 'outgoing' }]} />,
  );
  expect(log.scrollTop).toBe(500);
});
