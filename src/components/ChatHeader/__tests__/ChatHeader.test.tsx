import { fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { expect, it, vi } from 'vitest';
import { ChatHeader } from '../index.js';

it('keeps the host heading level and interactive actions', () => {
  const close = vi.fn();
  const ref = createRef<HTMLElement>();

  render(
    <ChatHeader
      ref={ref}
      className="shop"
      data-id="orders"
      heading={<h2>Alex</h2>}
      subtitle="Support"
      avatar={<span>AL</span>}
      actions={
        <button type="button" onClick={close}>
          Close
        </button>
      }
    />,
  );
  expect(ref.current).toHaveClass('rg-chat-header', 'shop');
  expect(ref.current).toHaveAttribute('data-id', 'orders');
  expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Alex');
  expect(screen.getByText('Support')).toBeInTheDocument();
  expect(screen.getByText('AL')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button'));
  expect(close).toHaveBeenCalledOnce();
});
