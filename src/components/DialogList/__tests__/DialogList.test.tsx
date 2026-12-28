import { fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { expect, it, vi } from 'vitest';
import { DialogCard } from '../../DialogCard/index.js';
import { ChatSidebar } from '../../ChatSidebar/index.js';
import { Search } from '../../Search/index.js';
import { DialogList } from '../index.js';

const items = [
  { id: 'a', title: 'Alex', unreadCount: 2 },
  { id: 'b', title: 'Guest', unreadCount: 0 },
];

it('uses the available sidebar search as the only tab stop for results', () => {
  const select = vi.fn();
  const change = vi.fn();
  const sidebar = (disabled = false) => (
    <ChatSidebar>
      <Search value="g" onValueChange={change} disabled={disabled} />
      <DialogList
        items={items}
        onSelect={select}
        renderCard={({ cardProps, item }) => (
          <DialogCard {...cardProps} disabled={item.id === 'a'} />
        )}
      />
    </ChatSidebar>
  );
  const { rerender } = render(sidebar());
  const search = screen.getByRole('searchbox');
  const guest = screen.getByRole('button', { name: 'Guest' });

  expect(guest.tabIndex).toBe(-1);
  search.focus();
  fireEvent.keyDown(search, { key: 'Enter', isComposing: true });
  fireEvent.keyDown(search, { key: 'Enter', keyCode: 229 });
  fireEvent.keyDown(search, { key: 'Enter', repeat: true });
  fireEvent.keyDown(search, { key: 'ArrowDown', shiftKey: true });
  expect(select).not.toHaveBeenCalled();
  expect(search).toHaveFocus();
  fireEvent.keyDown(search, { key: 'ArrowUp' });
  expect(guest).toHaveFocus();
  fireEvent.keyDown(guest, { key: 'Escape' });
  expect(search).toHaveFocus();
  expect(change).not.toHaveBeenCalled();
  fireEvent.keyDown(search, { key: 'Enter' });
  expect(select).toHaveBeenCalledWith('b');
  rerender(sidebar(true));
  expect(guest.tabIndex).toBe(0);
  rerender(sidebar());
  expect(guest.tabIndex).toBe(-1);
});

it('rerenders only the two cards whose selection changed', () => {
  const many = Array.from({ length: 100 }, (_, i) => ({
    ...items[0],
    id: String(i),
  }));
  const renderCard = vi.fn(() => null);
  const props = { items: many, onSelect: vi.fn(), renderCard };
  const { rerender } = render(<DialogList {...props} activeId="1" />);

  renderCard.mockClear();
  rerender(<DialogList {...props} activeId="1" />);
  expect(renderCard).not.toHaveBeenCalled();
  rerender(<DialogList {...props} activeId="2" />);
  expect(renderCard).toHaveBeenCalledTimes(2);
});

it('keeps focus and selection by ID when the host reorders or filters rows', () => {
  const ref = createRef<HTMLUListElement>();
  const onSelect = vi.fn();
  const props = { activeId: 'b', onSelect, ref };
  const { rerender } = render(<DialogList {...props} items={items} />);

  expect(screen.getByRole('list', { name: 'Conversations' })).toBe(ref.current);
  const guest = screen.getByRole('button', { current: true });

  guest.focus();
  rerender(<DialogList {...props} items={[items[1], items[0]]} />);
  expect(screen.getByRole('button', { current: true })).toBe(guest);
  expect(guest).toHaveFocus();
  rerender(<DialogList {...props} items={[items[0]]} filtered />);
  expect(screen.queryByRole('button', { current: true })).toBeNull();
  expect(onSelect).not.toHaveBeenCalled();
  rerender(<DialogList {...props} items={items} />);
  expect(screen.getByRole('button', { current: true })).toHaveTextContent(
    'Guest',
  );
  fireEvent.click(screen.getByRole('button', { name: /Alex/ }));
  expect(onSelect).toHaveBeenCalledWith('a');
  expect(screen.getByRole('button', { current: true })).toHaveTextContent(
    'Guest',
  );
});

it('moves focus across enabled buttons and links without selecting on arrow keys', () => {
  const onSelect = vi.fn();

  render(
    <DialogList
      items={[
        items[0],
        { id: 'paused', title: 'Paused', unreadCount: 0 },
        items[1],
      ]}
      onSelect={onSelect}
      aria-label="Orders"
      onKeyDown={(event) => {
        if (event.key === 'Home') event.preventDefault();
      }}
      renderCard={({ item, cardProps, onSelect: choose, defaultNode }) => {
        if (item.id === 'a') return <div>{defaultNode}</div>;
        if (item.id === 'paused') return <DialogCard {...cardProps} disabled />;

        return (
          <a href="#guest" onClick={choose}>
            {item.title}
          </a>
        );
      }}
    />,
  );
  expect(screen.getByRole('list')).toHaveAccessibleName('Orders');
  const first = screen.getByRole('button', { name: /Alex/ });
  const last = screen.getByRole('link');

  first.focus();
  fireEvent.keyDown(first, { key: 'ArrowDown', ctrlKey: true });
  expect(first).toHaveFocus();
  fireEvent.keyDown(first, { key: 'ArrowDown' });
  expect(last).toHaveFocus();
  fireEvent.keyDown(last, { key: 'Home' });
  expect(last).toHaveFocus();
  fireEvent.keyDown(last, { key: 'ArrowUp' });
  expect(first).toHaveFocus();
  fireEvent.keyDown(first, { key: 'End' });
  expect(last).toHaveFocus();
  expect(onSelect).not.toHaveBeenCalled();
  fireEvent.click(last);
  expect(onSelect).toHaveBeenCalledWith('b');
});

it('distinguishes loading, empty and filtered states and keeps cards during refresh failures', () => {
  const onRetry = vi.fn();
  const props = { items: [], onSelect: vi.fn() };
  const { rerender } = render(<DialogList {...props} loading />);

  expect(screen.getByRole('status')).toHaveTextContent('Loading conversations');
  rerender(<DialogList {...props} />);
  expect(screen.getByRole('status')).toHaveTextContent('No conversations');
  rerender(<DialogList {...props} filtered />);
  expect(screen.getByRole('status')).toHaveTextContent('No matches');
  rerender(
    <DialogList
      {...props}
      filtered
      labels={{ noMatches: 'Try a different search' }}
      renderState={({ state, defaultNode }) => (
        <strong>
          {state} {defaultNode}
        </strong>
      )}
    />,
  );
  expect(screen.getByRole('list')).toHaveTextContent(
    'noMatches Try a different search',
  );
  rerender(
    <DialogList
      {...props}
      items={items}
      error="Could not refresh"
      onRetry={onRetry}
    />,
  );
  expect(screen.getByRole('alert')).toHaveTextContent('Could not refresh');
  expect(screen.getByRole('button', { name: 'Guest' })).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
  expect(onRetry).toHaveBeenCalledOnce();
});
