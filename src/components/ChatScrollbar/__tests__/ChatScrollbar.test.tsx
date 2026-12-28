import { fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { expect, it, vi } from 'vitest';
import { ChatContainer } from '../../ChatContainer/index.js';
import { MessageList } from '../../MessageList/index.js';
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

it('restores hover on pointer movement after a resize skips pointerenter', () => {
  render(<ChatScrollbar>Messages</ChatScrollbar>);
  const region = screen.getByRole('region');
  const rail = region.querySelector('.rg-chat-scrollbar__track');

  fireEvent.pointerMove(region);
  expect(rail).toHaveAttribute('data-hover');
  fireEvent.pointerLeave(region);
  expect(rail).not.toHaveAttribute('data-hover');
});

it('lets the host name a log and manage its own focus order', () => {
  render(
    <ChatScrollbar role="log" aria-label="Orders" tabIndex={-1} dir="rtl" />,
  );
  const log = screen.getByRole('log', { name: 'Orders' });

  expect(log.tabIndex).toBe(-1);
  expect(log).toHaveAttribute('dir', 'rtl');
});

it('inherits visibility and lets each list override it without replacing the viewport', () => {
  const ref = createRef<HTMLDivElement>();
  const onScroll = vi.fn();

  function panel(enabled: boolean, override?: boolean) {
    return (
      <ChatContainer withScrollbar={enabled}>
        <MessageList
          ref={ref}
          messages={[]}
          withScrollbar={override}
          onScroll={onScroll}
        />
        <ChatScrollbar aria-label="Updates">Updates</ChatScrollbar>
      </ChatContainer>
    );
  }

  const { rerender, container } = render(panel(true));
  const log = screen.getByRole('log');
  const updates = screen.getByRole('region', { name: 'Updates' });
  const overlay = '.rg-chat-scrollbar__overlay';

  expect(log.querySelector(overlay)).toHaveAttribute('aria-hidden', 'true');
  expect(container.querySelector('[withscrollbar]')).toBeNull();
  log.focus();
  rerender(panel(true, false));
  expect(log.querySelector(overlay)).toBeNull();
  expect(updates.querySelector(overlay)).toBeInTheDocument();
  rerender(panel(false));
  expect(container.querySelector(overlay)).toBeNull();
  expect(ref.current).toBe(log);
  expect(log).toHaveFocus();
  fireEvent.scroll(log);
  expect(onScroll).toHaveBeenCalledOnce();
  rerender(panel(false, true));
  expect(log.querySelector(overlay)).toBeInTheDocument();
  expect(updates.querySelector(overlay)).toBeNull();
});
