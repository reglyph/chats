import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { Suspense } from 'react';
import { expect, it, vi } from 'vitest';
import { ChatContainer } from '../index.js';
import { ChatInput } from '../../ChatInput/index.js';
import { MessageList, type ChatMessage } from '../../MessageList/index.js';

const row: ChatMessage = {
  id: 'one',
  type: 'incoming',
  text: 'Ready to collect',
  author: { id: 'a', name: 'Alex' },
  createdAt: '2026-03-04T20:30:00Z',
};
const field = () => screen.getByRole('textbox');
const send = () => fireEvent.keyDown(field(), { key: 'Enter' });
const reply = () =>
  fireEvent.click(screen.getByRole('button', { name: 'Reply' }));

function request() {
  let finish!: (value: boolean) => void;
  let fail!: () => void;
  const result = new Promise<boolean>((resolve, reject) => {
    finish = resolve;
    fail = () => reject(new Error('Offline'));
  });

  return { result, finish, fail };
}

it.each([409, 500])(
  'retains the text and quote for an HTTP %i response',
  async (status) => {
    const onSend = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce({ ok: false });

    render(
      <ChatContainer>
        <MessageList messages={[row]} />
        <ChatInput onSend={onSend} defaultValue="Thanks!" />
      </ChatContainer>,
    );
    reply();
    send();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not send',
    );
    expect(field()).toHaveValue('Thanks!');
    expect(screen.getByText('Replying to Alex')).toBeVisible();
    send();
    await waitFor(() => expect(field()).toHaveValue(''));
    const payload = { text: 'Thanks!', replyToId: row.id };

    expect(onSend.mock.calls).toEqual([[payload], [payload]]);
    expect(screen.queryByRole('alert')).toBeNull();
    fireEvent.change(field(), { target: { value: 'Application receipt' } });
    send();
    await waitFor(() => expect(field()).toHaveValue(''));
  },
);

it.each(['hidden', 'revealed'])(
  'clears an accepted draft when Suspense is %s at confirmation',
  async (timing) => {
    const pending = request();
    const onSend = vi.fn(() => pending.result);
    const onValueChange = vi.fn();
    const wait = new Promise(() => {});

    function Pause(): never {
      throw wait;
    }

    const view = (paused: boolean) => (
      <Suspense fallback="Loading chat">
        <ChatContainer>
          <MessageList messages={[row]} />
          <ChatInput
            defaultValue="Thanks"
            onSend={onSend}
            withAttachments
            onValueChange={onValueChange}
          />
        </ChatContainer>
        {paused && <Pause />}
      </Suspense>
    );
    const { rerender } = render(view(false));
    const files = [new File(['test'], 'one.txt')];

    reply();
    fireEvent.paste(field(), { clipboardData: { files } });
    send();
    expect(onSend).toHaveBeenCalledWith({
      text: 'Thanks',
      replyToId: row.id,
      files,
    });
    rerender(view(true));
    expect(screen.getByText('Loading chat')).toBeVisible();

    if (timing === 'revealed') rerender(view(false));

    await act(async () => pending.finish(true));

    if (timing === 'hidden') rerender(view(false));

    expect(field()).toHaveValue('');
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith('');
    expect(screen.queryByText('one.txt')).toBeNull();
    expect(screen.queryByText('Replying to Alex')).toBeNull();
    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled();
    send();
    expect(onSend).toHaveBeenCalledOnce();
  },
);

it('does not notify the host when an accepted composer was unmounted', async () => {
  const pending = request();
  const onValueChange = vi.fn();
  const { unmount } = render(
    <ChatInput
      defaultValue="Old"
      onSend={() => pending.result}
      onValueChange={onValueChange}
    />,
  );

  send();
  unmount();
  await act(async () => pending.finish(true));
  expect(onValueChange).not.toHaveBeenCalled();
});

it.each(['accept', 'reject'])(
  'isolates text, files, replies and a late %s by conversation',
  async (outcome) => {
    const pending = request();
    const a = vi.fn(() => pending.result);
    const b = vi.fn();
    const view = (id: string) => (
      <ChatContainer conversationId={id}>
        <MessageList messages={[row]} />
        <ChatInput onSend={id === 'A' ? a : b} withAttachments />
      </ChatContainer>
    );
    const { container, rerender } = render(view('A'));
    const file = new File(['secret'], 'private.txt', { type: 'text/plain' });

    fireEvent.change(container.querySelector('input[type=file]')!, {
      target: { files: [file] },
    });
    fireEvent.change(field(), { target: { value: 'Private' } });
    reply();
    rerender(view('A'));
    send();
    expect(a).toHaveBeenCalledWith({
      text: 'Private',
      files: [file],
      replyToId: 'one',
    });
    rerender(view('B'));
    expect(field()).toHaveValue('');
    expect(field()).not.toHaveAttribute('readonly');
    expect(screen.queryByText('private.txt')).toBeNull();
    expect(screen.queryByText('Replying to Alex')).toBeNull();
    fireEvent.change(field(), { target: { value: 'Other' } });
    await act(async () => {
      if (outcome === 'accept') pending.finish(true);
      else pending.fail();
    });
    expect(screen.queryByRole('alert')).toBeNull();
    send();
    expect(b.mock.calls).toEqual([[{ text: 'Other' }]]);
  },
);

it('keeps the original single-argument reply handler in charge of server IDs', () => {
  const onReply = vi.fn();
  const onSend = vi.fn();
  const view = (disabled: boolean) => (
    <ChatContainer>
      <MessageList messages={[row]} onReply={onReply} />
      <ChatInput disabled={disabled} defaultValue="OK" onSend={onSend} />
    </ChatContainer>
  );
  const { rerender } = render(view(true));

  reply();
  rerender(view(false));
  reply();
  expect(onReply.mock.calls).toEqual([['one'], ['one']]);
  send();
  expect(onSend).toHaveBeenCalledWith({ text: 'OK' });
});

it('ignores hidden ancestors and restores the first visible field when another unmounts', async () => {
  const first = vi.fn();
  const second = vi.fn();
  const view = (extra: boolean) => (
    <ChatContainer>
      <MessageList messages={[row]} />
      <ChatInput aria-label="Primary" onSend={first} defaultValue="First" />
      {extra && (
        <div hidden>
          <ChatInput aria-label="Other" onSend={second} defaultValue="Second" />
        </div>
      )}
    </ChatContainer>
  );
  const { rerender } = render(view(true));

  reply();
  expect(field()).toHaveFocus();
  send();
  expect(first).toHaveBeenCalledWith({ text: 'First', replyToId: 'one' });
  const primary = field();
  const other = screen.getByRole('textbox', { hidden: true, name: 'Other' });

  other.closest('[hidden]')!.removeAttribute('hidden');
  primary.parentElement!.setAttribute('inert', '');
  await waitFor(() => {
    reply();
    expect(other).toHaveFocus();
  });
  fireEvent.keyDown(other, { key: 'Enter' });
  expect(second).toHaveBeenCalledWith({ text: 'Second', replyToId: 'one' });
  primary.parentElement!.removeAttribute('inert');
  rerender(view(false));
  reply();
  expect(primary).toHaveFocus();
});

it('reconnects a temporarily unmounted history after a failed send, without adopting a new list', async () => {
  const pending = request();
  const onSend = vi
    .fn()
    .mockReturnValueOnce(pending.result)
    .mockReturnValue(false);
  const view = (key?: string, message = row) => (
    <ChatContainer>
      {key && <MessageList key={key} messages={[message]} />}
      <ChatInput defaultValue="Retry" onSend={onSend} />
    </ChatContainer>
  );
  const { rerender } = render(view('first'));

  reply();
  send();
  rerender(view());
  await act(async () => pending.fail());
  rerender(view('first'));
  expect(field()).toHaveAccessibleDescription(/Replying to Alex/);
  send();
  expect(onSend).toHaveBeenCalledTimes(2);
  expect(onSend).toHaveBeenLastCalledWith({ text: 'Retry', replyToId: 'one' });
  rerender(view('other'));
  expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled();
  reply();
  rerender(view());
  rerender(view('other', { ...row, author: { id: 'b', name: 'Bob' } }));
  expect(screen.getByText('Original message unavailable')).toBeVisible();
  expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled();
});

it('distinguishes reply actions on documents with no caption', () => {
  const rows = ['order.txt', 'receipt.pdf'].map((name) => ({
    ...row,
    id: name,
    text: '',
    attachment: { id: name, kind: 'file' as const, name, size: 32 },
  }));

  render(
    <ChatContainer>
      <MessageList messages={rows} />
      <ChatInput onSend={vi.fn()} />
    </ChatContainer>,
  );
  const buttons = screen.getAllByRole('button', { name: 'Reply' });

  expect(buttons[0]).toHaveAccessibleDescription(/order\.txt$/);
  expect(buttons[1]).toHaveAccessibleDescription(/receipt\.pdf$/);
});

it('resets the local draft and reply with the form unless reset was canceled', async () => {
  const onValueChange = vi.fn();
  const { container } = render(
    <form>
      <ChatContainer>
        <MessageList messages={[row]} />
        <ChatInput
          defaultValue="Initial"
          onSend={vi.fn()}
          onValueChange={onValueChange}
          withAttachments
        />
      </ChatContainer>
    </form>,
  );
  const form = container.querySelector('form')!;

  fireEvent.change(field(), { target: { value: 'Edited' } });
  reply();
  fireEvent.change(container.querySelector('input[type=file]')!, {
    target: { files: [new File(['test'], 'test.txt', { type: 'text/plain' })] },
  });
  form.addEventListener('reset', (e) => e.preventDefault(), { once: true });
  await act(async () => form.reset());
  expect(field()).toHaveValue('Edited');
  expect(screen.getByText('Replying to Alex')).toBeVisible();
  await act(async () => form.reset());
  await waitFor(() => expect(field()).toHaveValue('Initial'));
  expect(onValueChange).toHaveBeenLastCalledWith('Initial');
  expect(screen.queryByText('Replying to Alex')).toBeNull();
  expect(screen.queryByText('test.txt')).toBeNull();
});

it('keeps new edits made before a deferred form reset runs', async () => {
  const change = vi.fn();
  const { container } = render(
    <form>
      <ChatContainer>
        <MessageList messages={[row]} />
        <ChatInput
          defaultValue="Initial"
          onSend={vi.fn()}
          onValueChange={change}
        />
      </ChatContainer>
    </form>,
  );

  fireEvent.change(field(), { target: { value: 'Previous draft' } });
  reply();
  container.querySelector('form')!.reset();
  fireEvent.change(field(), { target: { value: 'New draft' } });
  await waitFor(() =>
    expect(screen.queryByText('Replying to Alex')).toBeNull(),
  );
  expect(field()).toHaveValue('New draft');
  expect(change).toHaveBeenLastCalledWith('New draft');
});

it('clears only the reply selected before a form reset', async () => {
  const { container } = render(
    <form>
      <ChatContainer>
        <MessageList
          messages={[row, { ...row, id: 'two', text: 'New original' }]}
        />
        <ChatInput defaultValue="Initial" onSend={vi.fn()} />
      </ChatContainer>
    </form>,
  );

  fireEvent.change(field(), { target: { value: 'Previous draft' } });
  const actions = screen.getAllByRole('button', { name: 'Reply' });

  fireEvent.click(actions[0]);
  container.querySelector('form')!.reset();
  fireEvent.click(actions[1]);
  await waitFor(() => expect(field()).toHaveValue('Initial'));
  expect(field()).toHaveAccessibleDescription('Replying to Alex New original');
});

it('removes only the files present at the time of a form reset', async () => {
  const onSend = vi.fn();
  const { container } = render(
    <form>
      <ChatInput defaultValue="Initial" onSend={onSend} withAttachments />
    </form>,
  );
  const input = container.querySelector('input[type=file]')!;
  const old = new File(['old'], 'old.txt', { type: 'text/plain' });
  const added = new File(['new'], 'new.txt', { type: 'text/plain' });

  fireEvent.change(field(), { target: { value: 'Previous draft' } });
  fireEvent.change(input, { target: { files: [old] } });
  container.querySelector('form')!.reset();
  fireEvent.change(input, { target: { files: [added] } });
  await waitFor(() => expect(field()).toHaveValue('Initial'));
  send();
  expect(onSend).toHaveBeenCalledWith({ text: 'Initial', files: [added] });
});

it('does not reapply a local draft or clear host text after changing control mode', async () => {
  const pending = request();
  const onValueChange = vi.fn();
  const view = (value?: string) => (
    <ChatInput
      value={value}
      defaultValue="Local"
      onValueChange={onValueChange}
      onSend={() => pending.result}
    />
  );
  const { rerender } = render(view());

  send();
  rerender(view('External'));
  await act(async () => pending.finish(true));
  expect(field()).toHaveValue('External');
  expect(onValueChange).not.toHaveBeenCalled();
  rerender(view());
  expect(field()).toHaveValue('');
});

it('ignores a second submit in the same event batch until the pending request settles', async () => {
  const pending = request();
  const onSend = vi.fn(() => pending.result);

  render(<ChatInput defaultValue="Once" onSend={onSend} />);
  act(() => {
    send();
    send();
  });
  expect(onSend).toHaveBeenCalledOnce();
  await act(async () => pending.finish(true));
  expect(field()).toHaveValue('');
});

it('distinguishes numeric and string identifiers even when their React key would match', () => {
  const view = (conversationId: string | number) => (
    <ChatContainer conversationId={conversationId}>
      <MessageList messages={[row]} />
      <ChatInput onSend={vi.fn()} />
    </ChatContainer>
  );
  const { rerender } = render(view(1));

  fireEvent.change(field(), { target: { value: 'Private note' } });
  reply();
  rerender(view('1'));
  expect(field()).toHaveValue('');
  expect(screen.queryByText('Replying to Alex')).toBeNull();
});

it('checks the source of a selected message even with two mounted histories', () => {
  const onSend = vi.fn();
  const view = (messages: ChatMessage[]) => (
    <ChatContainer>
      <MessageList messages={messages} />
      <MessageList messages={[row]} />
      <ChatInput onSend={onSend} defaultValue="Do not forward" />
    </ChatContainer>
  );
  const { rerender } = render(view([row]));

  fireEvent.click(screen.getAllByRole('button', { name: 'Reply' })[0]);
  rerender(view([]));
  rerender(view([{ ...row, author: { id: 'b', name: 'Bob' } }]));
  expect(screen.getByText('Original message unavailable')).toBeVisible();
  send();
  expect(onSend).not.toHaveBeenCalled();
});

it('keeps individual selections when a pending send in another field fails', async () => {
  const pending = request();
  const save = vi.fn();

  render(
    <ChatContainer>
      <MessageList
        messages={[row, { ...row, id: 'two', text: 'New request' }]}
      />
      <ChatInput onSend={() => pending.result} defaultValue="First" />
      <ChatInput onSend={save} defaultValue="Second" />
    </ChatContainer>,
  );
  const [first, second] = screen.getAllByRole('textbox');
  const buttons = screen.getAllByRole('button', { name: 'Reply' });

  fireEvent.click(buttons[0]);
  fireEvent.keyDown(first, { key: 'Enter' });
  fireEvent.click(buttons[1]);
  await act(async () => pending.fail());
  expect(first).toHaveAccessibleDescription(/Ready to collect/);
  expect(second).toHaveAccessibleDescription(/New request/);
  expect(second).toHaveFocus();
  fireEvent.keyDown(second, { key: 'Enter' });
  expect(save).toHaveBeenCalledWith({ text: 'Second', replyToId: 'two' });
  expect(first).toHaveValue('First');
});

it('clears only the accepted local files and quote if the host takes over text while sending', async () => {
  const pending = request();
  const onSend = vi.fn().mockReturnValueOnce(pending.result);
  const onValueChange = vi.fn();
  const view = (value?: string) => (
    <ChatContainer>
      <MessageList messages={[row]} />
      <ChatInput
        value={value}
        defaultValue="Initial"
        onSend={onSend}
        onValueChange={onValueChange}
        withAttachments
      />
    </ChatContainer>
  );
  const { container, rerender } = render(view());

  fireEvent.change(container.querySelector('input[type=file]')!, {
    target: { files: [new File(['test'], 'test.txt', { type: 'text/plain' })] },
  });
  reply();
  send();
  rerender(view('Next'));
  await act(async () => pending.finish(true));
  expect(onValueChange).not.toHaveBeenCalled();
  expect(screen.queryByText('test.txt')).toBeNull();
  send();
  expect(onSend).toHaveBeenLastCalledWith({ text: 'Next' });
});

it('guards a synchronous acceptance for one event batch, then accepts an intentional repeat', async () => {
  const onSend = vi.fn();

  render(<ChatInput value="Same" onValueChange={vi.fn()} onSend={onSend} />);
  act(() => {
    send();
    send();
  });
  expect(onSend).toHaveBeenCalledOnce();
  await Promise.resolve();
  send();
  expect(onSend).toHaveBeenCalledTimes(2);
});
