import { fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { expect, it, vi } from 'vitest';
import { ChatScrollbar } from '../index.js';

it('forwards the ref and native scroll events to the focusable viewport', () => {
  const ref = createRef<HTMLDivElement>();
  const onScroll = vi.fn();
  render(
    <ChatScrollbar ref={ref} onScroll={onScroll} className="shop">
      History
    </ChatScrollbar>,
  );
  const viewport = screen.getByRole('region', { name: 'Messages' });
  expect(ref.current).toBe(viewport);
  expect(viewport).toHaveClass('rg-chat-scrollbar', 'shop');
  viewport.focus();
  expect(viewport).toHaveFocus();
  expect(viewport.tabIndex).toBe(0);
  fireEvent.scroll(viewport);
  expect(onScroll).toHaveBeenCalledOnce();
});

it('lets the host name a log and manage its own focus order', () => {
  render(
    <ChatScrollbar role="log" aria-label="Orders" tabIndex={-1} dir="rtl" />,
  );
  const log = screen.getByRole('log', { name: 'Orders' });
  expect(log.tabIndex).toBe(-1);
  expect(log).toHaveAttribute('dir', 'rtl');
});
