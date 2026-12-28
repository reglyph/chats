import { render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { expect, it } from 'vitest';
import { MessageGroup } from '../index.js';

it('keeps one avatar and preserves individual rows on prepend', () => {
  const ref = createRef<HTMLDivElement>();
  const group = (ids: string[]) => (
    <MessageGroup
      aria-label="Support"
      avatar={<span>TS</span>}
      className="orders"
      ref={ref}
    >
      {ids.map((id) => (
        <div key={id}>{id}</div>
      ))}
    </MessageGroup>
  );
  const { rerender } = render(group(['Second']));

  expect(screen.getByRole('group', { name: 'Support' })).toBe(ref.current);
  expect(ref.current).toHaveClass(
    'rg-message-group',
    'rg-message-group_type_incoming',
    'orders',
  );
  const second = screen.getByText('Second');

  rerender(group(['First', 'Second']));
  expect(screen.getByText('Second')).toBe(second);
  expect(screen.getByText('First').nextElementSibling).toBe(second);
  expect(screen.getAllByText('TS')).toHaveLength(1);
});

it('positions outgoing messages without reserving space for an absent avatar', () => {
  render(
    <MessageGroup type="outgoing" dir="rtl" avatar={false}>
      My reply
    </MessageGroup>,
  );
  const group = screen.getByRole('group');

  expect(group).toHaveClass('rg-message-group_type_outgoing');
  expect(group).toHaveAttribute('dir', 'rtl');
  expect(group).not.toHaveAttribute('type');
  expect(group.children).toHaveLength(1);
});
