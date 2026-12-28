import { fireEvent, render, screen } from '@testing-library/react';
import { createRef, useState } from 'react';
import { expect, it, vi } from 'vitest';
import { ChatContainer } from '../../ChatContainer/index.js';
import { ChatInput } from '../../ChatInput/index.js';
import { SupportWidget } from '../index.js';

function Conversation() {
  const [open, setOpen] = useState(false);

  return (
    <SupportWidget open={open} onOpenChange={setOpen}>
      <input aria-label="Draft" />
    </SupportWidget>
  );
}

it('shares the nearest widget preset while keeping container overrides local', () => {
  const props = { open: true, onOpenChange: vi.fn() };
  const content = (
    <div>
      <ChatContainer aria-label="Orders" theme="light">
        <ChatContainer aria-label="Details" />
      </ChatContainer>
      <ChatContainer aria-label="Returns" accent="mint" />
      <SupportWidget {...props} accent="violet">
        <ChatContainer aria-label="Billing" />
      </SupportWidget>
    </div>
  );
  const { rerender } = render(
    <SupportWidget {...props} theme="dark" accent="red">
      {content}
    </SupportWidget>,
  );
  const orders = screen.getByRole('region', { name: 'Orders' });
  const details = screen.getByRole('region', { name: 'Details' });
  const returns = screen.getByRole('region', { name: 'Returns' });
  const billing = screen.getByRole('region', { name: 'Billing' });

  expect(orders).toHaveAttribute('data-rg-theme', 'light');
  expect(orders).toHaveAttribute('data-rg-accent', 'red');
  expect(details).toHaveAttribute('data-rg-theme', 'dark');
  expect(details).toHaveAttribute('data-rg-accent', 'red');
  expect(returns).toHaveAttribute('data-rg-theme', 'dark');
  expect(returns).toHaveAttribute('data-rg-accent', 'mint');
  expect(billing).toHaveAttribute('data-rg-theme', 'light');
  expect(billing).toHaveAttribute('data-rg-accent', 'violet');

  rerender(<SupportWidget {...props}>{content}</SupportWidget>);
  expect(details).toHaveAttribute('data-rg-theme', 'light');
  expect(details).not.toHaveAttribute('data-rg-accent');
  expect(returns).toHaveAttribute('data-rg-accent', 'mint');
  expect(billing).toHaveAttribute('data-rg-accent', 'violet');
});

it('opens and minimizes a nonmodal chat without submitting the host form or losing a draft', () => {
  const submit = vi.fn();

  render(
    <form onSubmit={submit}>
      <Conversation />
    </form>,
  );
  const launcher = screen.getByRole('button', { name: 'Open support' });

  expect(launcher).toHaveAttribute('aria-expanded', 'false');
  expect(screen.queryByRole('dialog')).toBeNull();
  fireEvent.click(launcher);
  const panel = screen.getByRole('dialog', { name: 'Support chat' });

  expect(panel).toHaveFocus();
  expect(panel).not.toHaveAttribute('aria-modal');
  expect(launcher).toHaveAttribute('aria-controls', panel.id);
  expect(launcher).toHaveAttribute('aria-expanded', 'true');
  expect(launcher).toHaveAccessibleName('Minimize support');
  const field = screen.getByRole('textbox');

  field.focus();
  fireEvent.change(field, { target: { value: 'Still typing' } });
  fireEvent.keyDown(field, { key: 'Escape' });
  expect(launcher).toHaveFocus();
  expect(panel).not.toBeVisible();
  fireEvent.click(launcher);
  expect(screen.getByRole('textbox')).toBe(field);
  expect(field).toHaveValue('Still typing');
  fireEvent.click(launcher);
  expect(launcher).toHaveFocus();
  expect(submit).not.toHaveBeenCalled();
});

it('keeps focus in the composer when the panel opens and reopens', () => {
  function Help() {
    const [open, setOpen] = useState(false);

    return (
      <SupportWidget open={open} onOpenChange={setOpen}>
        <ChatContainer>
          <ChatInput
            autoFocus={open}
            value="Draft"
            onValueChange={vi.fn()}
            onSend={vi.fn()}
          />
        </ChatContainer>
      </SupportWidget>
    );
  }

  render(<Help />);
  const launcher = screen.getByRole('button', { name: 'Open support' });

  fireEvent.click(launcher);
  const input = screen.getByRole('textbox');

  expect(input).toHaveFocus();
  fireEvent.keyDown(input, { key: 'Escape' });
  expect(launcher).toHaveFocus();
  fireEvent.click(launcher);
  expect(input).toHaveFocus();
});

it('waits for the host to accept an open request and reports unread updates', () => {
  const change = vi.fn();
  const ref = createRef<HTMLDivElement>();
  const widget = (unreadCount: number) => (
    <SupportWidget
      ref={ref}
      className="shop"
      open={false}
      onOpenChange={change}
      unreadCount={unreadCount}
      theme="dark"
      accent="red"
      embedded
    />
  );
  const { rerender } = render(widget(0));
  const launcher = screen.getByRole('button', { name: 'Open support' });

  expect(ref.current).toHaveClass('shop', 'rg-support-widget_embedded');
  expect(ref.current).toHaveAttribute('data-rg-theme', 'dark');
  expect(ref.current).toHaveAttribute('data-rg-accent', 'red');
  fireEvent.click(launcher);
  expect(change).toHaveBeenCalledExactlyOnceWith(true);
  expect(launcher).toHaveAttribute('aria-expanded', 'false');
  rerender(widget(1));
  expect(launcher).toHaveAccessibleName('Open support, 1 unread message');
  rerender(widget(101));
  expect(launcher).toHaveAccessibleName('Open support, 101 unread messages');
  expect(launcher).toHaveTextContent('99+');
  rerender(widget(-1));
  expect(launcher).toHaveAccessibleName('Open support');
});

it('tracks the mobile keyboard only while the floating panel is open', () => {
  const viewport = Object.assign(new EventTarget(), {
    height: window.innerHeight - 250,
    offsetTop: 10,
  });

  vi.stubGlobal('visualViewport', viewport);

  try {
    const ref = createRef<HTMLDivElement>();
    const widget = (open: boolean, embedded = false) => (
      <SupportWidget
        ref={ref}
        open={open}
        embedded={embedded}
        onOpenChange={vi.fn()}
      />
    );
    const { rerender } = render(widget(true));
    const height = () =>
      ref.current?.style.getPropertyValue('--rg-widget-viewport-height');
    const bottom = () =>
      ref.current?.style.getPropertyValue('--rg-widget-viewport-bottom');

    expect(bottom()).toBe('240px');
    viewport.height = 360;
    viewport.dispatchEvent(new Event('resize'));
    expect(height()).toBe('360px');
    viewport.offsetTop = 18;
    viewport.dispatchEvent(new Event('scroll'));
    expect(bottom()).toBe(`${window.innerHeight - 378}px`);
    rerender(widget(false));
    viewport.dispatchEvent(new Event('resize'));
    expect(height()).toBe('');
    expect(bottom()).toBe('');
    rerender(widget(true, true));
    viewport.dispatchEvent(new Event('scroll'));
    expect(height()).toBe('');
    expect(bottom()).toBe('');
  } finally {
    vi.unstubAllGlobals();
  }
});

it('keeps focus and Escape local and respects canceled or composing keyboard events', () => {
  const escape = vi.fn();
  const hostKey = vi.fn();

  render(
    <div onKeyDown={hostKey}>
      <Conversation />
      <SupportWidget
        open
        onOpenChange={escape}
        labels={{ panel: 'Billing' }}
        onKeyDown={(event) => event.preventDefault()}
      />
      <input aria-label="Host field" />
    </div>,
  );
  fireEvent.keyDown(screen.getByRole('dialog', { name: 'Billing' }), {
    key: 'Escape',
  });
  expect(escape).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Open support' }));
  const first = screen.getByRole('dialog', { name: 'Support chat' });
  const second = screen.getByRole('dialog', { name: 'Billing' });

  expect(first.id).not.toBe(second.id);
  fireEvent.keyDown(first, { key: 'Escape', isComposing: true });
  fireEvent.keyDown(screen.getByRole('textbox', { name: 'Host field' }), {
    key: 'Escape',
  });
  expect(first).toBeVisible();
  hostKey.mockClear();
  fireEvent.keyDown(first, { key: 'Escape' });
  expect(first).not.toBeVisible();
  expect(second).toBeVisible();
  expect(hostKey).not.toHaveBeenCalled();
  expect(escape).not.toHaveBeenCalled();
});

it('allows a replacement button and leaves focus on the host when it closes the chat', () => {
  function Example() {
    const [open, setOpen] = useState(false);

    return (
      <>
        <input aria-label="Outside" onChange={() => setOpen(false)} />
        <SupportWidget
          open={open}
          onOpenChange={setOpen}
          unreadCount={4}
          labels={{
            open: 'Help',
            minimize: 'Hide',
            panel: 'Orders',
            unread: (n) => `${n} new`,
          }}
          renderLauncher={({ buttonProps, unreadCount }) => (
            <button {...buttonProps}>Help ({unreadCount})</button>
          )}
        />
      </>
    );
  }

  render(<Example />);
  const help = screen.getByRole('button', { name: 'Help, 4 new' });

  expect(help).toHaveTextContent('Help (4)');
  fireEvent.click(help);
  const panel = screen.getByRole('dialog', { name: 'Orders' });

  expect(panel).toHaveFocus();
  expect(help).toHaveAccessibleName('Hide');
  fireEvent.keyDown(panel, { key: 'Escape' });
  expect(help).toHaveFocus();
  fireEvent.click(help);
  const host = screen.getByRole('textbox', { name: 'Outside' });

  host.focus();
  fireEvent.change(host, { target: { value: 'x' } });
  expect(host).toHaveFocus();
  expect(panel).not.toBeVisible();
});
