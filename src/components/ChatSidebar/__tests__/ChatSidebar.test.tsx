import { render, screen, within } from '@testing-library/react';
import { createRef } from 'react';
import { expect, it } from 'vitest';
import { ChatSidebar } from '../index.js';

it('provides a named sidebar and forwards its content, ref and native attributes', () => {
  const ref = createRef<HTMLElement>();
  const { rerender } = render(
    <ChatSidebar className="orders" dir="rtl" ref={ref}>
      <button type="button">New conversation</button>
    </ChatSidebar>,
  );
  const sidebar = screen.getByRole('complementary', { name: 'Inbox' });
  expect(ref.current).toBe(sidebar);
  expect(sidebar).toHaveClass('rg-chat-sidebar', 'orders');
  expect(sidebar).toHaveAttribute('dir', 'rtl');
  expect(within(sidebar).getByRole('button')).toBeVisible();

  rerender(<ChatSidebar aria-label="Orders" />);
  expect(sidebar).toHaveAccessibleName('Orders');
  rerender(
    <ChatSidebar aria-labelledby="team">
      <h2 id="team">Team</h2>
    </ChatSidebar>,
  );
  expect(sidebar).toHaveAccessibleName('Team');
  expect(sidebar).not.toHaveAttribute('aria-label');
});
