import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { ChatContainer } from '../index.js';
import { ChatInput } from '../../ChatInput/index.js';
import { MessageList, type ChatMessage } from '../../MessageList/index.js';

const first: ChatMessage = {
  id: 'm1',
  type: 'incoming',
  text: 'Ready to collect',
  author: { id: 'a', name: 'Alex' },
  createdAt: '2026-03-04T20:30:00Z',
};
const second: ChatMessage = {
  id: 'm2',
  type: 'outgoing',
  text: '',
  attachment: { id: 'file', name: 'receipt.pdf', kind: 'file', size: 12 },
  createdAt: '2026-03-04T20:31:00Z',
};
const messages = [first, second];
const actions = () => screen.getAllByRole('button', { name: 'Reply' });

it('selects, replaces and cancels replies without lifting the draft into the host', () => {
  const onSend = vi.fn();
  const onClearReply = vi.fn();
  const renderBody = vi.fn(() => null);

  render(
    <ChatContainer>
      <MessageList messages={messages} renderBody={renderBody} />
      <ChatInput onSend={onSend} onClearReply={onClearReply} />
    </ChatContainer>,
  );
  const field = screen.getByRole('textbox');

  expect(renderBody).toHaveBeenCalledTimes(messages.length);
  fireEvent.click(actions()[0]);
  expect(field).toHaveFocus();
  expect(field).toHaveAccessibleDescription(
    'Replying to Alex Ready to collect',
  );
  renderBody.mockClear();
  fireEvent.change(field, { target: { value: 'Thanks!' } });
  expect(renderBody).not.toHaveBeenCalled();
  fireEvent.click(actions()[1]);
  expect(field).toHaveAccessibleDescription('Replying receipt.pdf');
  fireEvent.click(screen.getByRole('button', { name: 'Cancel reply' }));
  expect(onClearReply).toHaveBeenCalledOnce();
  expect(field).not.toHaveAccessibleDescription();
  fireEvent.keyDown(field, { key: 'Enter' });
  expect(onSend.mock.calls).toEqual([[{ text: 'Thanks!' }]]);
});

it('keeps a reply and files across a rejected send, locks selection and clears after retry', async () => {
  const onSend = vi
    .fn()
    .mockRejectedValueOnce(new Error('Offline'))
    .mockResolvedValueOnce(undefined);
  const { container } = render(
    <ChatContainer>
      <MessageList messages={messages} />
      <ChatInput defaultValue="Thanks" onSend={onSend} withAttachments />
    </ChatContainer>,
  );
  const field = screen.getByRole('textbox');
  const file = new File(['A'], 'a.txt', { type: 'text/plain' });

  fireEvent.change(container.querySelector('input[type=file]')!, {
    target: { files: [file] },
  });
  fireEvent.click(actions()[0]);
  fireEvent.keyDown(field, { key: 'Enter' });
  expect(field).toHaveAttribute('readonly');
  expect(actions()[1]).toBeDisabled();
  fireEvent.keyDown(field, { key: 'Enter' });
  expect(onSend).toHaveBeenCalledOnce();
  await screen.findByRole('alert');
  expect(field).toHaveValue('Thanks');
  expect(screen.getByText('Replying to Alex')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Send' }));
  await waitFor(() => expect(field).toHaveValue(''));
  const payload = { text: 'Thanks', replyToId: 'm1', files: [file] };

  expect(onSend.mock.calls).toEqual([[payload], [payload]]);
  expect(screen.queryByText('Replying to Alex')).toBeNull();
  expect(screen.queryByText('a.txt')).toBeNull();
  expect(actions()[1]).toBeEnabled();
});

it('lets onBeforeReply observe selection or replace it without losing the previous quote', () => {
  const onSend = vi.fn().mockReturnValueOnce(false);
  const onReply = vi.fn((id, event) => {
    if (id === 'm2') event.preventDefault();
  });

  render(
    <ChatContainer>
      <MessageList messages={messages} onBeforeReply={onReply} />
      <ChatInput defaultValue="OK" onSend={onSend} />
    </ChatContainer>,
  );
  fireEvent.click(actions()[0]);
  fireEvent.click(actions()[1]);
  expect(onReply.mock.calls.map(([id]) => id)).toEqual(['m1', 'm2']);
  const send = screen.getByRole('button', { name: 'Send' });

  fireEvent.click(send);
  expect(screen.getByText('Replying to Alex')).toBeVisible();
  fireEvent.click(send);
  expect(onSend).toHaveBeenCalledTimes(2);
  expect(onSend).toHaveBeenLastCalledWith({ text: 'OK', replyToId: 'm1' });
  expect(screen.queryByText('Replying to Alex')).toBeNull();
});

it('refreshes an existing draft when reply handling returns from the host', () => {
  const handler = vi.fn();
  const view = (text: string, external: boolean) => (
    <ChatContainer>
      <MessageList
        messages={[{ ...first, text }]}
        onReply={external ? handler : undefined}
      />
      <ChatInput onSend={vi.fn()} />
    </ChatContainer>
  );
  const { rerender } = render(view('Original', false));

  fireEvent.click(actions()[0]);
  expect(screen.getByRole('status')).toHaveTextContent('Original');
  rerender(view('Revised', true));
  expect(screen.getByText('Original message unavailable')).toBeVisible();
  fireEvent.click(actions()[0]);
  expect(handler).toHaveBeenCalledWith(first.id);
  rerender(view('Latest', false));
  expect(screen.getByRole('status')).toHaveTextContent('Latest');
});

it('respects a controlled empty selection and an external server ID', () => {
  const onReply = vi.fn();
  const onSend = vi.fn();
  const onClearReply = vi.fn();
  const view = (selected: boolean) => (
    <ChatContainer>
      <MessageList messages={messages} onReply={onReply} />
      <ChatInput
        defaultValue="OK"
        onSend={onSend}
        onClearReply={onClearReply}
        replyTo={
          selected
            ? {
                id: 'server',
                state: 'available',
                author: 'Sam',
                excerpt: 'Quote',
              }
            : undefined
        }
      />
    </ChatContainer>
  );
  const { rerender } = render(view(false));

  fireEvent.click(actions()[0]);
  expect(onReply).toHaveBeenCalledOnce();
  expect(screen.queryByText('Replying to Alex')).toBeNull();
  rerender(view(true));
  fireEvent.click(screen.getByRole('button', { name: 'Send' }));
  expect(onSend).toHaveBeenCalledWith({ text: 'OK', replyToId: 'server' });
  expect(screen.getByText('Replying to Sam')).toBeVisible();
  expect(onClearReply).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Cancel reply' }));
  expect(onClearReply).toHaveBeenCalledOnce();
});

it('keeps the original across ISO representations without ignoring changes of identity or precision', () => {
  const onSend = vi.fn();
  const view = (createdAt: string, author = first.author) => (
    <ChatContainer>
      <MessageList messages={[{ ...first, author, createdAt }]} />
      <ChatInput defaultValue="OK" onSend={onSend} />
    </ChatContainer>
  );
  const { rerender } = render(view(first.createdAt));

  fireEvent.click(actions()[0]);
  const send = screen.getByRole('button', { name: 'Send' });

  rerender(view('2026-03-04T20:30:00.000Z'));
  expect(send).toBeEnabled();
  rerender(view('2026-03-04T20:30:00.000001Z'));
  expect(send).toBeDisabled();
  rerender(view('2026-03-04T20:30:00.001Z'));
  expect(send).toBeDisabled();
  rerender(view('2026-03-04T20:30:00.000Z', { id: 'b', name: 'Alex' }));
  expect(send).toBeDisabled();
  rerender(view('2026-03-04T21:30:00.000000+01:00'));
  expect(send).toBeEnabled();
  fireEvent.click(send);
  expect(onSend).toHaveBeenCalledExactlyOnceWith({
    text: 'OK',
    replyToId: first.id,
  });
});

it('refreshes the selection and blocks stale replies when the original becomes unavailable', () => {
  const view = (rows: ChatMessage[]) => (
    <ChatContainer>
      <MessageList messages={rows} />
      <ChatInput defaultValue="OK" onSend={vi.fn()} />
    </ChatContainer>
  );
  const { rerender } = render(view([first]));

  fireEvent.click(actions()[0]);
  rerender(view([{ ...first, text: 'Updated' }]));
  expect(screen.getByRole('textbox')).toHaveAccessibleDescription(
    'Replying to Alex Updated',
  );

  for (const rows of [[{ ...first, unavailable: true }], []]) {
    rerender(view(rows));
    expect(screen.getByText('Original message unavailable')).toBeVisible();
    expect(screen.queryByText('Replying to Alex')).toBeNull();
    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled();
  }
});

it('preserves a hidden draft and respects reply restrictions as the chat reopens', () => {
  const view = (hidden: boolean, enabled = true) => (
    <ChatContainer>
      <MessageList
        messages={messages}
        withReplies={enabled}
        canReply={(row) => row.type === 'incoming'}
      />
      <ChatInput hidden={hidden} defaultValue="Thanks" onSend={vi.fn()} />
    </ChatContainer>
  );
  const { rerender } = render(view(false));

  expect(actions()).toHaveLength(1);
  fireEvent.click(actions()[0]);
  rerender(view(true));
  expect(screen.queryByRole('button', { name: 'Reply' })).toBeNull();
  rerender(view(false));
  expect(screen.getByRole('textbox')).toHaveValue('Thanks');
  expect(screen.getByRole('textbox')).toHaveAccessibleDescription(
    'Replying to Alex Ready to collect',
  );
  rerender(view(false, false));
  expect(screen.queryByRole('button', { name: 'Reply' })).toBeNull();
  expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled();
});

it('isolates nested chats and starts a fresh draft when the conversation key changes', () => {
  const view = (id: string) => (
    <ChatContainer aria-label="Outer">
      <MessageList messages={[first]} />
      <ChatInput onSend={vi.fn()} />
      <ChatContainer aria-label="Inner" key={id}>
        <MessageList messages={[first]} />
        <ChatInput onSend={vi.fn()} />
      </ChatContainer>
    </ChatContainer>
  );
  const { rerender } = render(view('one'));
  const inner = within(screen.getByRole('region', { name: 'Inner' }));

  fireEvent.click(inner.getByRole('button', { name: 'Reply' }));
  expect(inner.getByRole('textbox')).toHaveFocus();
  expect(screen.getAllByRole('textbox')[0]).not.toHaveAccessibleDescription();
  fireEvent.change(inner.getByRole('textbox'), {
    target: { value: 'Private' },
  });
  rerender(view('two'));
  expect(screen.queryByText('Replying to Alex')).toBeNull();
  expect(screen.getAllByRole('textbox')[1]).toHaveValue('');
});
