import { fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { expect, it, vi } from 'vitest';
import { DialogCard, type DialogSummary } from '../index.js';

const item: DialogSummary = {
  id: 'a',
  title: 'Alex Morgan',
  status: 'online',
  preview: 'On my way!',
  updatedAt: new Date(2026, 2, 4, 20, 30).toISOString(),
  unreadCount: 1,
};

it('names unread messages and presence without repeating the avatar', () => {
  const ref = createRef<HTMLButtonElement>();
  const onSelect = vi.fn();
  const { rerender } = render(
    <DialogCard
      item={item}
      active
      onSelect={onSelect}
      ref={ref}
      className="shop"
    />,
  );
  const card = screen.getByRole('button', {
    name: /Online Alex Morgan 20:30 On my way! 1 unread message$/,
  });

  expect(ref.current).toBe(card);
  expect(card).toHaveClass('rg-dialog-card', 'shop');
  expect(card).toHaveAttribute('type', 'button');
  expect(card).toHaveAttribute('aria-current', 'true');
  expect(screen.getByText('20:30')).toHaveAttribute('datetime', item.updatedAt);
  expect(screen.getByRole('img')).toHaveAccessibleName('1 unread message');
  fireEvent.click(card);
  expect(onSelect).toHaveBeenCalledWith('a');
  rerender(<DialogCard item={{ ...item, unreadCount: 2 }} />);
  expect(card).not.toHaveAttribute('aria-current');
  expect(card).toHaveAccessibleName(/2 unread messages$/);
  rerender(<DialogCard item={{ id: 'b', title: 'Guest', unreadCount: 0 }} />);
  expect(card).toHaveAccessibleName('Guest');
  expect(card.querySelector('time')).toBeNull();
});

it('shows a receipt only when the preview has no error or unread count', () => {
  const read = { ...item, unreadCount: 0 };
  const { rerender } = render(<DialogCard item={read} receipt="Seen" />);

  expect(screen.getByText('Seen')).toBeVisible();
  rerender(<DialogCard item={item} receipt="Seen" />);
  expect(screen.queryByText('Seen')).toBeNull();
  rerender(<DialogCard item={read} receipt="Seen" error="Send failed" />);
  expect(screen.queryByText('Seen')).toBeNull();
});

it('preserves host presentation and lets the host cancel selection', () => {
  const onSelect = vi.fn();

  render(
    <DialogCard
      item={item}
      onSelect={onSelect}
      onClick={(event) => event.preventDefault()}
      avatar={<span>Shop</span>}
      status={<span>Available</span>}
      badge="Pinned"
      formatTime={() => 'Yesterday'}
      formatUnread={(count) => `${count} new`}
      error="Send failed"
    />,
  );
  const card = screen.getByRole('button');

  expect(card).toHaveAccessibleName(
    /Shop Available Alex Morgan Pinned Yesterday Send failed 1 new/,
  );
  expect(card).not.toHaveTextContent('On my way!');
  fireEvent.click(card);
  expect(onSelect).not.toHaveBeenCalled();
});
