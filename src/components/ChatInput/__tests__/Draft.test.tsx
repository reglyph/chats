import { fireEvent, render, screen } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { ChatInput, type ChatInputProps } from '../index.js';

const replyTo = {
  state: 'available',
  id: 'server-42',
  author: 'River',
  excerpt: 'Can you share your receipt?',
} as const;
const file = {
  id: 'file-77',
  name: 'receipt.png',
  size: 1200,
  kind: 'image',
  url: '/files/receipt.png',
} as const;
const ready = { state: 'ready', file } as const;
const failed = {
  state: 'failed',
  name: file.name,
  error: 'Connection lost.',
} as const;
const filePolicy = {
  accept: ['image/png', 'image/jpeg', 'text/plain'],
  maxBytes: 2 * 1024 * 1024,
};

function setup(overrides: Partial<ChatInputProps> = {}) {
  const props = {
    value: ' Here it is. ',
    onValueChange: vi.fn(),
    onSend: vi.fn(),
    ...overrides,
  };
  const view = render(<ChatInput {...props} />);
  const field = screen.getByRole('textbox');
  const send = screen.getByRole('button', { name: 'Send' });
  return { ...view, props, field, send };
}

describe('ChatInput drafts', () => {
  it('strips stale quote fields before invoking a custom draft preview', () => {
    const renderReply = vi.fn(() => 'Removed');
    const { send } = setup({
      replyTo: { ...replyTo, state: 'unavailable' },
      renderReply,
    });
    expect(renderReply).toHaveBeenCalledWith(
      expect.objectContaining({
        replyTo: { id: replyTo.id, state: 'unavailable' },
      }),
    );
    expect(send).toBeDisabled();
  });

  it('sends only the original server ID and removes revoked content immediately', () => {
    const onClearReply = vi.fn();
    const { props, field, send, rerender } = setup({ replyTo, onClearReply });
    expect(field).toHaveAccessibleDescription(/Replying to River/);
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(props.onSend).toHaveBeenCalledExactlyOnceWith({
      text: props.value,
      replyToId: replyTo.id,
    });
    rerender(
      <ChatInput
        {...props}
        replyTo={{ state: 'unavailable', id: replyTo.id }}
      />,
    );
    expect(screen.queryByText(replyTo.excerpt)).toBeNull();
    expect(field).toHaveAccessibleDescription('Original message unavailable');
    expect(send).toBeDisabled();
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(props.onSend).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel reply' }));
    expect(onClearReply).toHaveBeenCalledOnce();
    expect(field).toHaveFocus();
    expect(field).toHaveValue(props.value);
    rerender(<ChatInput {...props} replyTo={undefined} />);
    expect(send).toBeEnabled();
    expect(field).not.toHaveAttribute('aria-describedby');
  });

  it.each(['', '  ', 'With a caption'])(
    'sends a ready file and quote with %j',
    (value) => {
      const { props, send, field } = setup({
        value,
        replyTo,
        attachment: ready,
      });
      expect(field).toHaveAccessibleDescription(
        /receipt.png.*1.2 kB.*Ready to send/,
      );
      fireEvent.click(send);
      expect(props.onSend).toHaveBeenCalledExactlyOnceWith({
        text: value,
        replyToId: replyTo.id,
        attachmentId: file.id,
      });
      expect(field).toHaveFocus();
      expect(props.onValueChange).not.toHaveBeenCalled();
    },
  );

  it('keeps the text and quote editable while a file uploads, fails or is removed', () => {
    const onRetryUpload = vi.fn();
    const onRemoveAttachment = vi.fn();
    const { props, field, send, rerender } = setup({
      replyTo,
      onRetryUpload,
      onRemoveAttachment,
      attachment: {
        state: 'uploading',
        name: file.name,
        previewUrl: 'blob:https://example.test/1',
      },
    });
    expect(field).toHaveAccessibleDescription(/Uploading…/);
    expect(screen.getByRole('presentation')).toHaveAttribute(
      'src',
      'blob:https://example.test/1',
    );
    expect(send).toBeDisabled();
    fireEvent.keyDown(field, { key: 'Enter' });
    rerender(<ChatInput {...props} attachment={failed} />);
    expect(screen.getByRole('alert')).toHaveTextContent(failed.error);
    expect(send).toBeDisabled();
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(props.onSend).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Retry upload' }));
    expect(onRetryUpload).toHaveBeenCalledOnce();
    expect(field).toHaveFocus();
    rerender(
      <ChatInput {...props} attachment={{ ...failed, retryable: false }} />,
    );
    expect(screen.queryByRole('button', { name: 'Retry upload' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Remove attachment' }));
    expect(onRemoveAttachment).toHaveBeenCalledOnce();
    expect(field).toHaveValue(props.value);
    expect(field).toHaveAccessibleDescription(/Replying to River/);
    rerender(<ChatInput {...props} attachment={undefined} />);
    expect(send).toBeEnabled();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('requires both file selection and a valid policy before exposing the picker', () => {
    const onFileSelect = vi.fn();
    const { container, rerender, props } = setup({ filePolicy });
    expect(container.querySelector('input')).toBeNull();
    rerender(
      <ChatInput
        {...props}
        onFileSelect={onFileSelect}
        filePolicy={undefined}
      />,
    );
    expect(container.querySelector('input')).toBeNull();
    rerender(
      <ChatInput
        {...props}
        onFileSelect={onFileSelect}
        filePolicy={{ accept: [], maxBytes: 64 }}
      />,
    );
    expect(container.querySelector('input')).toBeNull();
    rerender(<ChatInput {...props} onFileSelect={onFileSelect} />);
    const button = screen.getByRole('button', { name: 'Attach file' });
    expect(button).toHaveAccessibleDescription('PNG, JPEG, TXT · Up to 2 MiB');
    const picker =
      container.querySelector<HTMLInputElement>('input[type=file]')!;
    expect(picker).not.toHaveAttribute('multiple');
    expect(picker.accept).toBe(filePolicy.accept.join(','));
    const selected = new File(['A'], 'a.txt', { type: 'text/plain' });
    fireEvent.change(picker, { target: { files: [] } });
    fireEvent.change(picker, { target: { files: [selected] } });
    expect(onFileSelect).toHaveBeenCalledExactlyOnceWith(selected);
    expect(props.onSend).not.toHaveBeenCalled();
    expect(screen.queryByRole('status')).toBeNull();
  });

  it.each([{ disabled: true }, { readOnly: true }])(
    'locks every action for %o',
    (state) => {
      const { container, props } = setup({
        ...state,
        replyTo,
        filePolicy,
        attachment: failed,
        onClearReply: vi.fn(),
        onFileSelect: vi.fn(),
        onRemoveAttachment: vi.fn(),
        onRetryUpload: vi.fn(),
      });
      for (const button of screen.getAllByRole('button'))
        expect(button).toBeDisabled();
      const picker = container.querySelector('input')!;
      expect(picker).toBeDisabled();
      fireEvent.change(picker, { target: { files: [new File([], 'a.txt')] } });
      expect(props.onFileSelect).not.toHaveBeenCalled();
    },
  );

  it('supports independent content and button overrides while retaining native behavior', () => {
    const { props, container } = setup({
      filePolicy,
      onFileSelect: vi.fn(),
      replyTo,
      attachment: ready,
      labels: {
        replyingTo: (author) => `To ${author}`,
        replaceFile: 'Change photo',
        fileLimits: ({ maxBytes }) => `Maximum ${maxBytes} bytes`,
        ready: 'Uploaded',
      },
      formatFileSize: (size) => `${size} bytes`,
      renderAttachButton: ({ buttonProps, defaultNode }) => {
        expect(defaultNode.type).toBe('button');
        expect(buttonProps.ref).toBeDefined();
        return <button {...buttonProps}>Change</button>;
      },
      renderReply: ({ replyTo, defaultNode }) => (
        <section data-reply={replyTo.id}>{defaultNode}</section>
      ),
      renderAttachment: ({ attachment, defaultNode }) => (
        <div data-state={attachment.state}>{defaultNode}</div>
      ),
    });
    const button = screen.getByRole('button', { name: 'Change photo' });
    expect(button).toHaveAttribute('type', 'button');
    expect(button).toHaveAccessibleDescription(
      `Maximum ${filePolicy.maxBytes} bytes`,
    );
    const click = vi.spyOn(container.querySelector('input')!, 'click');
    fireEvent.click(button);
    expect(click).toHaveBeenCalledOnce();
    expect(container.querySelector('[data-state=ready]')).toHaveTextContent(
      '1200 bytes · Uploaded',
    );
    expect(container.querySelector('[data-reply=server-42]')).toHaveTextContent(
      'To River',
    );
    expect(props.onFileSelect).not.toHaveBeenCalled();
  });

  it('filters both kinds of preview URL before invoking a host renderer', () => {
    const renderAttachment = vi.fn(() => null);
    const { props, rerender } = setup({
      attachment: { ...ready, file: { ...file, url: 'javascript:void(0)' } },
      renderAttachment,
    });
    expect(renderAttachment).toHaveBeenLastCalledWith(
      expect.objectContaining({
        attachment: { ...ready, file: { ...file, url: undefined } },
      }),
    );
    rerender(
      <ChatInput
        {...props}
        attachment={{ ...failed, previewUrl: '//other.test/path' }}
      />,
    );
    expect(renderAttachment).toHaveBeenLastCalledWith(
      expect.objectContaining({
        attachment: { ...failed, previewUrl: undefined },
      }),
    );
  });

  it('drops failed thumbnails and checks preview URLs even on the server', () => {
    const { container, props, rerender } = setup({ attachment: ready });
    fireEvent.error(container.querySelector('img')!);
    expect(container.querySelector('img')).toBeNull();
    expect(screen.getByText(file.name)).toBeVisible();
    const attachment = {
      ...ready,
      file: { ...file, url: 'https://files.example.test/1' },
    };
    const html = renderToStaticMarkup(
      <ChatInput {...props} attachment={attachment} />,
    );
    expect(html).toContain(file.name);
    expect(html).not.toContain('files.example.test');
    rerender(
      <ChatInput
        {...props}
        attachment={attachment}
        trustedAttachmentOrigins={['https://files.example.test']}
      />,
    );
    expect(container.querySelector('img')).toHaveAttribute(
      'src',
      attachment.file.url,
    );
  });
});
