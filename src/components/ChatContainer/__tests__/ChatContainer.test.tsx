import { fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { expect, it, vi } from 'vitest';
import { ChatContainer } from '../index.js';
import { ChatInput } from '../../ChatInput/index.js';
import { MessageList } from '../../MessageList/index.js';

const messages = [
  {
    id: 'm1',
    type: 'incoming' as const,
    text: 'Ready to collect',
    createdAt: '2026-03-04T20:30:00Z',
  },
];

it('provides names and a placeholder without requiring extra configuration', () => {
  const input = { value: '', onValueChange: () => {}, onSend: () => {} };
  const { rerender } = render(
    <ChatContainer accent="red">
      <MessageList messages={[]} />
      <ChatInput {...input} />
    </ChatContainer>,
  );
  const panel = screen.getByRole('region', { name: 'Chat' });

  expect(panel).toHaveAttribute('data-rg-accent', 'red');
  expect(screen.getByRole('log')).toHaveAccessibleName('Messages');
  expect(screen.getByRole('textbox')).toHaveAccessibleName('Message');
  expect(screen.getByRole('textbox')).toHaveAttribute(
    'placeholder',
    'Type a message…',
  );
  expect(screen.getByRole('button')).toHaveAccessibleName('Send');

  rerender(
    <ChatContainer aria-labelledby="topic">
      <h2 id="topic">Orders</h2>
      <MessageList messages={[]} aria-label="Order history" />
      <ChatInput
        {...input}
        aria-label="Reply"
        placeholder=""
        sendLabel="Submit"
      />
    </ChatContainer>,
  );
  expect(panel).not.toHaveAttribute('data-rg-accent');
  expect(panel).not.toHaveAttribute('aria-label');
  expect(panel).toHaveAccessibleName('Orders');
  expect(screen.getByRole('log')).toHaveAccessibleName('Order history');
  expect(screen.getByRole('textbox')).toHaveAccessibleName('Reply');
  expect(screen.getByRole('textbox')).toHaveAttribute('placeholder', '');
  expect(screen.getByRole('button')).toHaveAccessibleName('Submit');
});

it('preserves keyboard access to history when the composer is disabled or absent', () => {
  const view = (disabled: boolean, reply = true) => (
    <ChatContainer>
      <MessageList
        messages={messages}
        formatTime={() => '20:30'}
        withReplies={reply}
        onReply={reply ? vi.fn() : undefined}
      />
      <ChatInput
        value=""
        onValueChange={vi.fn()}
        onSend={vi.fn()}
        disabled={disabled}
      />
    </ChatContainer>
  );
  const { rerender } = render(view(false));
  const input = screen.getByRole('textbox');
  const log = screen.getByRole('log');
  const reply = screen.getByRole('button', { name: 'Reply' });

  expect(log.tabIndex).toBe(-1);
  expect(reply.tabIndex).toBe(-1);
  expect(reply).toHaveAccessibleDescription('20:30 Ready to collect');
  input.focus();
  fireEvent.keyDown(input, { key: 'ArrowUp', altKey: true, isComposing: true });
  expect(input).toHaveFocus();
  fireEvent.keyDown(input, { key: 'ArrowUp', altKey: true });
  expect(reply).toHaveFocus();
  fireEvent.keyDown(reply, { key: 'ArrowDown' });
  expect(input).toHaveFocus();
  rerender(view(true));
  expect(log.tabIndex).toBe(0);
  expect(reply.tabIndex).toBe(0);
  rerender(view(false, false));
  fireEvent.keyDown(input, { key: 'ArrowUp', altKey: true });
  expect(log).toHaveFocus();
  fireEvent.keyDown(log, { key: 'Escape' });
  expect(input).toHaveFocus();
  rerender(
    <ChatContainer>
      <MessageList messages={messages} />
    </ChatContainer>,
  );
  expect(log.tabIndex).toBe(0);
});

it('keeps reply shortcuts in the active chat when panels are nested', () => {
  const input = { value: '', onValueChange: vi.fn(), onSend: vi.fn() };
  const history = { messages, onReply: vi.fn() };

  render(
    <ChatContainer>
      <ChatContainer>
        <MessageList {...history} labels={{ reply: 'Reply inside' }} />
        <ChatInput {...input} aria-label="Inside" />
      </ChatContainer>
      <MessageList {...history} labels={{ reply: 'Reply outside' }} />
      <ChatInput {...input} aria-label="Outside" />
    </ChatContainer>,
  );

  for (const name of ['Outside', 'Inside']) {
    const field = screen.getByRole('textbox', { name });
    const reply = screen.getByRole('button', {
      name: 'Reply ' + name.toLowerCase(),
    });

    field.focus();
    fireEvent.keyDown(field, { key: 'ArrowUp', altKey: true });
    expect(reply).toHaveFocus();
    fireEvent.keyDown(reply, { key: 'Escape' });
    expect(field).toHaveFocus();
  }
});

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
  expect(billing).not.toHaveAttribute('data-rg-accent');
  expect(billing).not.toHaveAttribute('style');
});

it('navigates reply actions across visible histories in document order', () => {
  render(
    <ChatContainer>
      <div style={{ display: 'none' }}>
        <MessageList messages={messages} />
      </div>
      <MessageList messages={messages} />
      <MessageList messages={messages} />
      <ChatInput onSend={vi.fn()} />
    </ChatContainer>,
  );
  const field = screen.getByRole('textbox');
  const [first, last] = screen.getAllByRole('button', { name: 'Reply' });

  fireEvent.keyDown(field, { key: 'ArrowUp', altKey: true });
  expect(last).toHaveFocus();
  fireEvent.keyDown(last, { key: 'ArrowUp' });
  expect(first).toHaveFocus();
  fireEvent.keyDown(first, { key: 'ArrowUp' });
  expect(first).toHaveFocus();
  fireEvent.keyDown(first, { key: 'ArrowDown' });
  expect(last).toHaveFocus();
  fireEvent.keyDown(last, { key: 'ArrowDown' });
  expect(field).toHaveFocus();
});

it('skips CSS-hidden reply actions in both directions and when entering history', () => {
  const rows = ['one', 'two', 'three'].map((id) => ({ ...messages[0], id }));
  const view = (hidden: string) => (
    <ChatContainer>
      <MessageList
        messages={rows}
        renderReplyButton={({ message, buttonProps }) => (
          <button
            {...buttonProps}
            style={{ display: message.id === hidden ? 'none' : undefined }}
          >
            {message.id}
          </button>
        )}
      />
      <ChatInput onSend={vi.fn()} />
    </ChatContainer>
  );
  const { rerender } = render(view('two'));
  const field = screen.getByRole('textbox');
  const first = screen.getByText('one');
  const last = screen.getByText('three');

  fireEvent.keyDown(field, { key: 'ArrowUp', altKey: true });
  expect(last).toHaveFocus();
  fireEvent.keyDown(last, { key: 'ArrowUp' });
  expect(first).toHaveFocus();
  fireEvent.keyDown(first, { key: 'ArrowDown' });
  expect(last).toHaveFocus();
  fireEvent.keyDown(last, { key: 'Escape' });
  rerender(view('three'));
  fireEvent.keyDown(field, { key: 'ArrowUp', altKey: true });
  expect(screen.getByText('two')).toHaveFocus();
});

it.each(['unavailable', 'locked', 'regrouped'])(
  'keeps keyboard navigation in history when a focused reply is %s',
  (change) => {
    const rows = [...messages, { ...messages[0], id: 'm2' }];
    const view = (updated: boolean) => (
      <ChatContainer>
        <MessageList
          messages={
            !updated
              ? rows
              : change === 'regrouped'
                ? rows.slice(1)
                : [
                    rows[0],
                    { ...rows[1], unavailable: change === 'unavailable' },
                  ]
          }
        />
        <ChatInput readOnly={updated && change === 'locked'} onSend={vi.fn()} />
      </ChatContainer>
    );
    const { rerender } = render(view(false));
    const field = screen.getByRole('textbox');

    fireEvent.keyDown(field, { key: 'ArrowUp', altKey: true });
    expect(screen.getAllByRole('button', { name: 'Reply' })[1]).toHaveFocus();
    rerender(view(true));
    const target =
      change === 'regrouped'
        ? screen.getByRole('button', { name: 'Reply' })
        : screen.getByRole('log');

    expect(target).toHaveFocus();
    fireEvent.keyDown(target, { key: 'Escape' });
    expect(field).toHaveFocus();
  },
);

it('leaves the host focused when a previously focused reply disappears', () => {
  const view = (unavailable: boolean) => (
    <>
      <button>Host</button>
      <ChatContainer>
        <MessageList messages={[{ ...messages[0], unavailable }]} />
        <ChatInput onSend={vi.fn()} />
      </ChatContainer>
    </>
  );
  const { rerender } = render(view(false));

  screen.getByRole('button', { name: 'Reply' }).focus();
  const host = screen.getByRole('button', { name: 'Host' });

  host.focus();
  rerender(view(true));
  expect(host).toHaveFocus();
});

it('applies explicit height before style and keeps unrelated styles intact', () => {
  const view = (height?: number | string) => (
    <ChatContainer height={height} style={{ height: 123, width: '70%' }} />
  );
  const { rerender } = render(view(400));
  const panel = screen.getByRole('region');

  expect(panel).toHaveStyle({ height: '400px', width: '70%' });
  rerender(view('75vh'));
  expect(panel).toHaveStyle({ height: '75vh' });
  rerender(view());
  expect(panel).toHaveStyle({ height: '123px' });
});
