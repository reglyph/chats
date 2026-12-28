import { fireEvent, render, screen } from '@testing-library/react';
import { createRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { ChatInput, type ChatInputProps } from '../index.js';

function setup(overrides: Partial<ChatInputProps> = {}) {
  const props = {
    value: 'Hello',
    onValueChange: vi.fn(),
    onSend: vi.fn(),
    ...overrides,
  };
  const view = render(<ChatInput {...props} />);
  const field = screen.getByRole('textbox');
  const button = screen.getByRole('button');

  return { ...view, ...props, field, button };
}

describe('ChatInput', () => {
  it('only focuses on request and keeps the normal keyboard indicator after blur', () => {
    const props = { value: 'Draft', onValueChange: vi.fn(), onSend: vi.fn() };
    const { rerender } = render(<ChatInput {...props} />);
    const field = screen.getByRole('textbox');
    const button = screen.getByRole('button');

    expect(field).not.toHaveFocus();

    rerender(<ChatInput {...props} autoFocus />);
    expect(field).toHaveFocus();
    expect(field).toHaveAttribute('data-rg-autofocus');
    expect(field).not.toHaveAttribute('data-rg-pointer');
    button.focus();
    expect(field).not.toHaveAttribute('data-rg-autofocus');
    rerender(<ChatInput {...props} autoFocus value="Updated" />);
    expect(button).toHaveFocus();
    field.focus();
    expect(field).not.toHaveAttribute('data-rg-autofocus');
  });

  it('can autofocus on mount without scrolling or selecting the draft', () => {
    const focus = vi.spyOn(HTMLTextAreaElement.prototype, 'focus');

    try {
      const { field } = setup({ autoFocus: true });

      expect(field).toHaveFocus();
      expect(focus).toHaveBeenCalledExactlyOnceWith({ preventScroll: true });
      expect(field).toHaveAttribute('data-rg-autofocus');
      const textarea = field as HTMLTextAreaElement;

      expect(textarea.selectionStart).toBe(textarea.selectionEnd);
    } finally {
      focus.mockRestore();
    }
  });

  it.each([{ disabled: true }, { readOnly: true }, { hidden: true }])(
    'skips autofocus for an unavailable field with %o',
    (props) => {
      const onFocus = vi.fn();
      const { container } = render(
        <ChatInput
          {...props}
          autoFocus
          value=""
          onFocus={onFocus}
          onValueChange={vi.fn()}
          onSend={vi.fn()}
        />,
      );

      expect(onFocus).not.toHaveBeenCalled();
      expect(container.querySelector('textarea')).not.toHaveAttribute(
        'data-rg-autofocus',
      );
    },
  );

  it('hides the entire composer including the send action', () => {
    render(
      <ChatInput
        hidden
        value="Draft"
        onValueChange={vi.fn()}
        onSend={vi.fn()}
      />,
    );
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('forwards native attributes and the ref to the controlled textarea', () => {
    const ref = createRef<HTMLTextAreaElement>();
    const onValueChange = vi.fn();
    const props = {
      ref,
      'className': 'custom',
      'style': { backgroundColor: 'pink' },
      'aria-label': 'Reply',
      'placeholder': 'Type a reply',
      'maxLength': 100,
      onValueChange,
      'onSend': vi.fn(),
    };
    const { rerender } = render(<ChatInput {...props} value="" />);
    const field = screen.getByRole('textbox', { name: 'Reply' });

    expect(ref.current).toBe(field);
    expect(field).toHaveClass('rg-chat-input__field', 'custom');
    expect(field).toHaveStyle({ backgroundColor: 'rgb(255, 192, 203)' });
    expect(field).toHaveAttribute('placeholder', 'Type a reply');
    expect(field).toHaveAttribute('maxlength', '100');
    fireEvent.change(field, { target: { value: 'New draft' } });
    expect(onValueChange).toHaveBeenCalledWith('New draft');
    expect(field).toHaveValue('');
    rerender(<ChatInput {...props} value="New draft" />);
    expect(field).toHaveValue('New draft');
  });

  it('keeps multiline input intact and ignores held Enter', () => {
    const value = '  First\nSecond  ';
    const { field, onSend, onValueChange } = setup({ value });

    expect(field).toHaveAttribute('rows', '2');
    expect(fireEvent.keyDown(field, { key: 'a' })).toBe(true);
    expect(fireEvent.keyDown(field, { key: 'Enter', shiftKey: true })).toBe(
      true,
    );
    expect(onSend).not.toHaveBeenCalled();
    expect(fireEvent.keyDown(field, { key: 'Enter' })).toBe(false);
    expect(fireEvent.keyDown(field, { key: 'Enter', repeat: true })).toBe(
      false,
    );
    expect(onSend).toHaveBeenCalledExactlyOnceWith({ text: value });
    expect(onValueChange).not.toHaveBeenCalled();
    expect(field).toHaveValue(value);
  });

  it('leaves the IME confirmation key alone', () => {
    const onCompositionStart = vi.fn();
    const onCompositionEnd = vi.fn();
    const { field, button, onSend } = setup({
      onCompositionStart,
      onCompositionEnd,
    });

    fireEvent.compositionStart(field);
    expect(fireEvent.keyDown(field, { key: 'Enter' })).toBe(true);
    fireEvent.click(button);
    fireEvent.compositionEnd(field);
    expect(fireEvent.keyDown(field, { key: 'Enter', isComposing: true })).toBe(
      true,
    );
    expect(fireEvent.keyDown(field, { key: 'Enter', keyCode: 229 })).toBe(true);
    expect(onCompositionStart).toHaveBeenCalledOnce();
    expect(onCompositionEnd).toHaveBeenCalledOnce();
    expect(onSend).not.toHaveBeenCalled();
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(onSend).toHaveBeenCalledOnce();
  });

  it.each([
    { value: '' },
    { value: ' \n\t' },
    { disabled: true },
    { readOnly: true },
  ])('blocks both ways to send for %o', (props) => {
    const { field, button, onSend } = setup(props);

    expect(button).toBeDisabled();
    fireEvent.click(button);
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(onSend).not.toHaveBeenCalled();
  });

  it('respects cancelled native change and key handlers', () => {
    const { field, onValueChange, onSend } = setup({
      onChange: (event) => event.preventDefault(),
      onKeyDown: (event) => event.preventDefault(),
    });

    fireEvent.change(field, { target: { value: 'Ignored' } });
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(onValueChange).not.toHaveBeenCalled();
    expect(onSend).not.toHaveBeenCalled();
  });

  it('restores focus without submitting the host form or sending twice on double click', () => {
    const onSubmit = vi.fn();
    const onSend = vi.fn();

    render(
      <form onSubmit={onSubmit}>
        <ChatInput value="Hello" onValueChange={vi.fn()} onSend={onSend} />
      </form>,
    );
    const field = screen.getByRole('textbox', { name: 'Message' });
    const button = screen.getByRole('button', { name: 'Send' });

    button.focus();
    expect(fireEvent.pointerDown(button)).toBe(true);
    fireEvent.click(button, { detail: 1 });
    expect(fireEvent.pointerDown(button)).toBe(false);
    fireEvent.click(button, { detail: 2 });
    expect(onSend).toHaveBeenCalledExactlyOnceWith({ text: 'Hello' });
    expect(field).toHaveFocus();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('leaves rejection and acceptance to the host and allows a second identical draft', () => {
    const commit = vi.fn().mockReturnValueOnce(false).mockReturnValue(true);

    function Composer() {
      const [draft, setDraft] = useState('Hello');
      const [error, setError] = useState('');

      return (
        <ChatInput
          aria-describedby="hint"
          value={draft}
          error={error}
          onValueChange={setDraft}
          onSend={(payload) => {
            if (commit(payload)) {
              setDraft('');
              setError('');
            } else {
              setError('Try again.');
            }
          }}
        />
      );
    }

    render(<Composer />);
    const field = screen.getByRole('textbox');
    const button = screen.getByRole('button');

    fireEvent.click(button);
    const alert = screen.getByRole('alert');

    expect(field).toHaveValue('Hello');
    expect(field).toHaveAttribute('aria-invalid', 'true');
    expect(field).toHaveAttribute('aria-describedby', `hint ${alert.id}`);
    fireEvent.click(button);
    expect(field).toHaveValue('');
    expect(field).not.toHaveAttribute('aria-invalid');
    expect(field).toHaveAttribute('aria-describedby', 'hint');
    expect(button).toBeDisabled();
    fireEvent.change(field, { target: { value: 'Hello' } });
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(commit.mock.calls).toEqual(Array(3).fill([{ text: 'Hello' }]));
  });

  it('exposes an accessible replacement action and the default node', () => {
    const { button, field, onSend } = setup({
      sendLabel: 'Reply',
      renderSendButton: ({ buttonProps, defaultNode }) => {
        expect(defaultNode.type).toBe('button');
        expect(buttonProps.ref).toBeDefined();

        return <button {...buttonProps}>Reply</button>;
      },
    });

    expect(button).toHaveAttribute('type', 'button');
    expect(button).toHaveAccessibleName('Reply');
    fireEvent.click(button);
    expect(onSend).toHaveBeenCalledExactlyOnceWith({ text: 'Hello' });
    expect(field).toHaveFocus();
  });

  it('lets a host cancel the action before the default button handles it', () => {
    const { button, onSend } = setup({
      renderSendButton: ({ defaultNode }) => (
        <div onClickCapture={(event) => event.preventDefault()}>
          {defaultNode}
        </div>
      ),
    });

    fireEvent.click(button);
    expect(onSend).not.toHaveBeenCalled();
  });
});
