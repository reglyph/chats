import { render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { expect, it } from 'vitest';
import { ChatContainer } from '../index.js';

it('keeps the name, ref, dimensions and theme local to each section', () => {
  const ref = createRef<HTMLElement>();
  render(
    <>
      <ChatContainer
        ref={ref}
        className="shop"
        theme="dark"
        aria-label="Shop"
        style={{ 'height': 360, '--rg-accent': 'navy' }}
      >
        One
      </ChatContainer>
      <ChatContainer aria-label="Billing">Two</ChatContainer>
    </>,
  );
  const shop = screen.getByRole('region', { name: 'Shop' });
  const billing = screen.getByRole('region', { name: 'Billing' });
  expect(shop).toBe(ref.current);
  expect(shop).toHaveClass('rg-chat-container', 'shop');
  expect(shop).toHaveAttribute('data-rg-theme', 'dark');
  expect(shop).toHaveStyle({ 'height': '360px', '--rg-accent': 'navy' });
  expect(billing).toHaveAttribute('data-rg-theme', 'light');
  expect(billing).not.toHaveAttribute('style');
});
