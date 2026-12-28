import { render, screen, within } from '@testing-library/react';
import { createRef } from 'react';
import { expect, it } from 'vitest';
import { Avatar } from '../../Avatar/index.js';
import { AvatarGroup } from '../index.js';

const team = ['Alex', 'Sam', 'Taylor', 'Mia'].map((name) => (
  <Avatar key={name} name={name} />
));

it('omits empty groups and announces additional team members after the first three', () => {
  const { rerender } = render(<AvatarGroup>{null}</AvatarGroup>);

  expect(screen.queryByRole('group')).toBeNull();
  rerender(
    <AvatarGroup>
      {false}
      {team}
    </AvatarGroup>,
  );
  const group = screen.getByRole('group', { name: 'Support team' });

  expect(within(group).getByRole('img', { name: 'Taylor' })).toBeVisible();
  expect(within(group).queryByRole('img', { name: 'Mia' })).toBeNull();
  expect(
    within(group).getByRole('img', { name: '1 more team member' }),
  ).toHaveTextContent('+1');
  rerender(<AvatarGroup limit={1}>{team}</AvatarGroup>);
  expect(
    within(group).getByRole('img', { name: '3 more team members' }),
  ).toHaveTextContent('+3');
});

it('supports a custom limit, formatter and native attributes', () => {
  const ref = createRef<HTMLSpanElement>();
  const { rerender } = render(
    <AvatarGroup
      ref={ref}
      className="shop"
      aria-label="Orders"
      limit={2}
      formatRemaining={(count) => <strong>{count} others</strong>}
    >
      {team}
    </AvatarGroup>,
  );

  expect(ref.current).toBe(screen.getByRole('group', { name: 'Orders' }));
  expect(ref.current).toHaveClass('rg-avatar-group', 'shop');
  expect(screen.getAllByRole('img')).toHaveLength(2);
  expect(screen.getByText('2 others').tagName).toBe('STRONG');
  rerender(<AvatarGroup limit={4}>{team}</AvatarGroup>);
  expect(screen.getAllByRole('img')).toHaveLength(4);
  expect(screen.queryByText('2 others')).toBeNull();
});
