import { act, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import { ChatContainer, ChatProvider } from '../../index.js';
import { DialogCard } from '../../DialogCard/index.js';
import { MessageTime } from '../../Message/index.js';
import { MessageList, type ChatMessage } from '../../MessageList/index.js';

afterEach(() => {
  vi.useRealTimers();
});

function row(id: string, createdAt: string): ChatMessage {
  return { id, createdAt, text: id, type: 'incoming' };
}

it('inherits a localized date and tooltip across providers and SSR', () => {
  const iso = '2026-03-08T22:15:23Z';
  const view = (
    <ChatProvider locale="fr-FR">
      <ChatContainer
        locale="invalid!"
        timeZone="Europe/Paris"
        dateSeparators="date"
      >
        <MessageList messages={[row('a', iso)]} />
      </ChatContainer>
    </ChatProvider>
  );

  expect(
    renderToString(
      <ChatProvider locale="fr-FR">
        <MessageTime dateTime={iso} />
      </ChatProvider>,
    ),
  ).toContain('8 mars 2026');
  const { container } = render(view);

  expect(container.querySelector('.rg-separator')).toHaveTextContent(
    '8 mars 2026',
  );
  expect(container.querySelector('time')?.title).toMatch(
    /8 mars 2026.+23:15:23/,
  );
});

it('keeps relative days Gregorian when localized dates use a different calendar', () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-03-09T04:15:00Z'));
  const { container } = render(
    <ChatContainer locale="ar-SA" timeZone="America/New_York">
      <MessageList
        messages={[
          row('a', '2026-03-08T05:10:00Z'),
          row('b', '2026-03-09T04:01:00Z'),
        ]}
        labels={{ today: 'اليوم', yesterday: 'أمس' }}
      />
    </ChatContainer>,
  );

  expect(
    Array.from(
      container.querySelectorAll('.rg-separator'),
      (node) => node.textContent,
    ),
  ).toEqual(['أمس', 'اليوم']);
});

it('groups by the chosen calendar day across a short DST day and shares the clock with dialog cards', () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-03-09T04:15:00Z'));
  const messages = [
    row('a', '2026-03-08T04:59:00Z'),
    row('b', '2026-03-08T05:10:00Z'),
    row('c', '2026-03-09T03:59:00Z'),
    row('d', '2026-03-09T04:01:23Z'),
  ];
  const view = (zone: string) => (
    <ChatProvider timeZone={zone}>
      <ChatContainer>
        <MessageList messages={messages} />
      </ChatContainer>
      <DialogCard
        item={{
          id: '1',
          title: 'Inbox',
          unreadCount: 0,
          updatedAt: messages[3].createdAt,
        }}
      />
    </ChatProvider>
  );
  const { container, rerender } = render(view('America/New_York'));
  const days = () =>
    Array.from(
      container.querySelectorAll('.rg-separator'),
      (el) => el.textContent,
    );

  expect(days()).toEqual(['7 Mar 2026', 'Yesterday', 'Today']);
  const times = screen.getAllByText('00:01');

  expect(times).toHaveLength(2);

  for (const time of times) {
    expect(time).toHaveAttribute('datetime', messages[3].createdAt);
    expect(time.title).toMatch(/9 Mar 2026.+00:01:23/);
  }

  rerender(view('UTC'));
  expect(days()).toEqual(['Yesterday', 'Today']);
  expect(screen.getAllByText('04:01')).toHaveLength(2);
});

it('honours an explicit local override, preserves custom content and tolerates an unknown zone', () => {
  const iso = '2026-09-10T23:12:34Z';
  const local = new Intl.DateTimeFormat('en-GB', { timeStyle: 'short' }).format(
    new Date(iso),
  );

  render(
    <ChatProvider timeZone="Asia/Tokyo">
      <MessageTime dateTime={iso}>Custom</MessageTime>
      <ChatContainer timeZone="default">
        <MessageTime dateTime={iso} />
      </ChatContainer>
      <ChatProvider timeZone="Unknown/Zone">
        <MessageTime dateTime={iso} />
      </ChatProvider>
      <MessageTime dateTime={iso} title="Override">
        Other
      </MessageTime>
    </ChatProvider>,
  );
  expect(screen.getAllByText(local)).toHaveLength(2);
  expect(screen.getByText('Custom').title).toMatch(/11 Sept? 2026.+08:12:34/);
  expect(screen.getByText('Other').title).toBe('Override');
});

it('updates at midnight and can replace or hide automatic labels without removing manual separators', () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-31T23:59:59Z'));
  const messages = [
    { ...row('hello', '2026-12-31T22:00:00Z'), separatorBefore: 'Unread' },
  ];
  const { rerender } = render(
    <ChatContainer timeZone="UTC">
      <MessageList messages={messages} labels={{ yesterday: 'Previous day' }} />
    </ChatContainer>,
  );

  expect(screen.getByText('Today')).toBeInTheDocument();
  act(() => vi.advanceTimersByTime(1000));
  expect(screen.getByText('Previous day')).toBeInTheDocument();
  rerender(
    <ChatContainer timeZone="UTC" dateSeparators="date">
      <MessageList messages={messages} />
    </ChatContainer>,
  );
  expect(screen.getByText('31 Dec 2026')).toBeInTheDocument();
  rerender(
    <ChatContainer timeZone="UTC" dateSeparators="date">
      <MessageList messages={messages} dateSeparators={false} />
    </ChatContainer>,
  );
  expect(screen.queryByText('31 Dec 2026')).toBeNull();
  expect(screen.getByText('Unread')).toBeInTheDocument();
});

it('hydrates a static UTC timestamp before switching to the local clock', () => {
  const iso = '2026-03-04T23:59:00Z';
  const view = <MessageTime dateTime={iso} />;
  const container = document.createElement('div');

  container.innerHTML = renderToString(view);
  const time = container.querySelector('time')!;

  expect(time.textContent).toBe('23:59');
  expect(time.title).toContain('4 Mar 2026');
  render(view, { container, hydrate: true });
  expect(container.querySelector('time')).toBe(time);
  expect(time.textContent).toBe(
    new Intl.DateTimeFormat('en-GB', { timeStyle: 'short' }).format(
      new Date(iso),
    ),
  );
});

it('animates arrivals only, with per-list and provider controls', () => {
  const at = '2026-06-05T00:00:00Z';
  const first = row('first', at);
  const older = row('older', at);
  const { container, rerender } = render(<MessageList messages={[first]} />);
  const animated = () => container.querySelectorAll('[data-animation]');

  expect(animated()).toHaveLength(0);
  rerender(
    <MessageList
      messages={[older, first, row('new', at)]}
      messageAnimation="scale"
    />,
  );
  expect(animated()).toHaveLength(1);
  expect(animated()[0]).toHaveAttribute('data-message-id', 'new');
  expect(animated()[0]).toHaveAttribute('data-animation', 'scale');
  rerender(
    <ChatProvider messageAnimation={false}>
      <MessageList messages={[first]} />
    </ChatProvider>,
  );
  rerender(
    <ChatProvider messageAnimation={false}>
      <MessageList messages={[first, row('second', at)]} />
    </ChatProvider>,
  );
  expect(animated()).toHaveLength(0);
});
