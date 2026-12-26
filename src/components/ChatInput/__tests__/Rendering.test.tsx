import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState, type ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { ChatInput } from '../index.js';

const quote = {
  state: 'available',
  id: 'm1',
  author: 'River',
  excerpt: 'Receipt?',
} as const;

function renderer() {
  return vi.fn(({ defaultNode }: { defaultNode: ReactNode }) => defaultNode);
}

describe('ChatInput rendering', () => {
  it.each(['local', 'controlled'])(
    'keeps unrelated parts stable when typing a %s draft',
    (mode) => {
      const renderReply = renderer();
      const renderAttachment = renderer();
      const renderAttachButton = renderer();
      const renderSendButton = renderer();
      const onSend = vi.fn();
      const labels = { ready: 'Ready' };
      function Composer() {
        const [text, setText] = useState('');
        return (
          <ChatInput
            {...(mode === 'controlled' && {
              value: text,
              onValueChange: setText,
            })}
            onSend={onSend}
            withAttachments
            replyTo={quote}
            labels={labels}
            renderReply={renderReply}
            renderAttachment={renderAttachment}
            renderAttachButton={renderAttachButton}
            renderSendButton={renderSendButton}
          />
        );
      }
      render(<Composer />);
      const field = screen.getByRole('textbox');
      const send = screen.getByRole('button', { name: 'Send' });
      expect(send).toBeDisabled();
      const files = ['a.txt', 'b.txt'].map((name) => new File([name], name));
      fireEvent.paste(field, { clipboardData: { files } });
      expect(send).toBeEnabled();
      const parts = [
        renderReply,
        renderAttachment,
        renderAttachButton,
        renderSendButton,
      ];
      for (const part of parts) {
        expect(part).toHaveBeenCalled();
        part.mockClear();
      }
      for (const value of ['H', 'Hi', 'Hi!'])
        fireEvent.change(field, { target: { value } });
      expect(field).toHaveValue('Hi!');
      expect(parts.map((part) => part.mock.calls.length)).toEqual([0, 0, 0, 0]);
      fireEvent.click(send);
      expect(onSend).toHaveBeenCalledWith({
        text: 'Hi!',
        replyToId: quote.id,
        files,
      });
    },
  );

  it('uses the latest host actions and payload while the send button stays enabled', () => {
    const first = vi.fn();
    const next = vi.fn();
    const renderSendButton = renderer();
    const props = { renderSendButton, onValueChange: vi.fn() };
    const { rerender } = render(
      <ChatInput {...props} value="one" onSend={first} />,
    );
    renderSendButton.mockClear();
    rerender(
      <ChatInput {...props} value="two" replyTo={quote} onSend={next} />,
    );
    expect(renderSendButton).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(first).not.toHaveBeenCalled();
    expect(next).toHaveBeenCalledWith({ text: 'two', replyToId: quote.id });
  });

  it('updates preview actions and the selected files while keeping the textarea mounted', () => {
    const onSend = vi.fn();
    const previous = vi.fn();
    const clear = vi.fn();
    const remove = vi.fn();
    const upload = vi.fn();
    const attachment = {
      state: 'ready',
      file: { id: 'a', name: 'a.txt', size: 15, kind: 'file' },
    } as const;
    const props = { onSend, replyTo: quote, attachment, withAttachments: true };
    const { container, rerender } = render(
      <ChatInput
        {...props}
        onClearReply={previous}
        onRemoveAttachment={previous}
        onFileSelect={previous}
      />,
    );
    const field = screen.getByRole('textbox');
    fireEvent.change(field, { target: { value: 'Notes' } });
    rerender(
      <ChatInput
        {...props}
        onClearReply={clear}
        onRemoveAttachment={remove}
        onFileSelect={upload}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Cancel reply' }));
    expect(clear).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole('button', { name: 'Remove attachment' }));
    expect(remove).toHaveBeenCalledWith(0);
    const file = new File(['new'], 'new.txt');
    fireEvent.change(container.querySelector('input')!, {
      target: { files: [file] },
    });
    expect(upload).toHaveBeenCalledWith(file);
    expect(previous).not.toHaveBeenCalled();
    rerender(
      <ChatInput
        onSend={onSend}
        renderSendButton={({ buttonProps }) => (
          <button {...buttonProps}>Updated</button>
        )}
      />,
    );
    expect(screen.getByRole('textbox')).toBe(field);
    expect(field).toHaveFocus();
    expect(field).not.toHaveAttribute('aria-describedby');
    fireEvent.click(screen.getByText('Updated'));
    expect(onSend).toHaveBeenCalledWith({ text: 'Notes' });
  });

  it('resets through the current external form even when its node was replaced', async () => {
    const view = (key: string) => (
      <>
        <form key={key} id="composer" />
        <ChatInput form="composer" defaultValue="Initial" onSend={vi.fn()} />
      </>
    );
    const { rerender, container } = render(view('first'));
    const field = screen.getByRole('textbox');
    fireEvent.change(field, { target: { value: 'Draft' } });
    rerender(view('second'));
    expect(field).toHaveValue('Draft');
    container.querySelector('form')!.reset();
    await waitFor(() => expect(field).toHaveValue('Initial'));
  });

  it('links each error to the failed preview in its own composer', () => {
    const attachments = [
      { state: 'uploading', name: 'other.txt' },
      { state: 'failed', name: 'receipt.pdf', error: 'Offline' },
    ] as const;
    render(
      <>
        <ChatInput attachments={attachments} onSend={vi.fn()} />
        <ChatInput attachments={attachments} onSend={vi.fn()} />
      </>,
    );
    const fields = screen.getAllByRole('textbox');
    const locate = screen.getAllByRole('button', { name: 'receipt.pdf' });
    const alerts = screen.getAllByRole('alert');
    for (const [index, field] of fields.entries()) {
      const [trayId, errorId] = field
        .getAttribute('aria-describedby')!
        .split(' ');
      expect(alerts[index]).toHaveAttribute('id', errorId);
      fireEvent.click(locate[index]);
      expect(
        document.getElementById(trayId)?.contains(document.activeElement),
      ).toBe(true);
      expect(document.activeElement).toHaveTextContent('Offline');
    }
  });
});
