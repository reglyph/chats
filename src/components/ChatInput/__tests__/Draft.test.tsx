import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ChatContainer } from '../../ChatContainer/index.js';
import { ChatSidebar } from '../../ChatSidebar/index.js';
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
  it('waits for acceptance, keeps rejected files and prevents duplicate sends', async () => {
    let finish!: (ok: boolean) => void;
    const onSend = vi
      .fn<ChatInputProps['onSend']>()
      .mockImplementationOnce(
        () =>
          new Promise<boolean>((resolve) => {
            finish = resolve;
          }),
      )
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(true);
    const { field, send } = setup({ withAttachments: true, onSend });
    const files = [new File(['hello'], 'a.txt')];

    fireEvent.paste(field, { clipboardData: { files } });
    fireEvent.click(send);
    expect(send).toBeDisabled();
    expect(field).toHaveAttribute('readonly');
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(onSend).toHaveBeenCalledOnce();
    await act(async () => finish(false));
    expect(screen.getByText('a.txt')).toBeVisible();
    await act(async () => {
      fireEvent.click(send);
    });
    expect(screen.getByRole('alert')).toHaveTextContent('Could not send');
    expect(send).toBeEnabled();
    await act(async () => {
      fireEvent.click(send);
    });
    expect(onSend).toHaveBeenLastCalledWith(expect.objectContaining({ files }));
    expect(screen.queryByText('a.txt')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('keeps the submitted draft through a pending reset and retries with fresh file arrays', async () => {
    let finish!: (accepted: boolean) => void;
    const onSend = vi
      .fn<ChatInputProps['onSend']>()
      .mockImplementationOnce(({ files }) => {
        files?.pop();

        return new Promise<boolean>((resolve) => {
          finish = resolve;
        });
      })
      .mockReturnValueOnce(false);
    const { container } = render(
      <form>
        <ChatInput withAttachments onSend={onSend} />
      </form>,
    );
    const field = screen.getByRole('textbox');
    const files = [new File(['a'], 'a.txt')];

    fireEvent.paste(field, { clipboardData: { files } });
    fireEvent.change(field, { target: { value: 'Notes' } });
    const send = screen.getByRole('button', { name: 'Send' });

    fireEvent.click(send);
    container.querySelector('form')!.reset();
    await act(async () => finish(false));
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    fireEvent.click(send);
    expect(onSend).toHaveBeenLastCalledWith({ text: 'Notes', files });
  });

  it('refuses ambiguous drops and skips a CSS-hidden composer', () => {
    const first = vi.fn();
    const second = vi.fn();
    const input = {
      withAttachments: true,
      value: '',
      onValueChange: vi.fn(),
      onSend: vi.fn(),
    };
    const view = (display: string) => (
      <ChatContainer>
        <div style={{ display }}>
          <ChatInput {...input} onFilesSelect={first} />
        </div>
        <div>History</div>
        <ChatInput {...input} onFilesSelect={second} />
      </ChatContainer>
    );
    const { rerender } = render(view('block'));
    const target = screen.getByText('History');
    const files = [new File(['a'], 'a.txt')];
    const dataTransfer = { files, types: ['Files'] };

    fireEvent.drop(target, { dataTransfer });
    expect(first).not.toHaveBeenCalled();
    expect(second).not.toHaveBeenCalled();
    rerender(view('none'));
    fireEvent.dragOver(target, { dataTransfer });
    fireEvent.dragOver(target, { dataTransfer });
    fireEvent.drop(target, { dataTransfer });
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledExactlyOnceWith(files);
  });

  it('honors inherited fieldset state for local drops and shared history', () => {
    const first = vi.fn();
    const second = vi.fn();
    const props = { withAttachments: true, onSend: vi.fn() };
    const view = (both: boolean) => (
      <ChatContainer>
        <div>History</div>
        <fieldset disabled>
          <ChatInput {...props} onFilesSelect={first} />
        </fieldset>
        {both && <ChatInput {...props} onFilesSelect={second} />}
      </ChatContainer>
    );
    const { container, rerender } = render(view(false));
    const history = screen.getByText('History');
    const field = screen.getByRole('textbox');
    const files = [new File(['a'], 'a.txt')];
    const dataTransfer = { files, types: ['Files'] };

    expect(field).toBeDisabled();
    fireEvent.dragOver(history, { dataTransfer });
    fireEvent.drop(history, { dataTransfer });
    fireEvent.drop(field, { dataTransfer });
    fireEvent.paste(field, { clipboardData: { files } });
    expect(first).not.toHaveBeenCalled();

    rerender(view(true));
    fireEvent.drop(history, { dataTransfer });
    expect(second).toHaveBeenCalledExactlyOnceWith(files);
    const group = container.querySelector('fieldset')!;

    group.disabled = false;
    fireEvent.drop(field, { dataTransfer });
    expect(first).toHaveBeenCalledExactlyOnceWith(files);
    fireEvent.dragOver(field, { dataTransfer });
    group.disabled = true;
    fireEvent.drop(field, { dataTransfer });
    expect(first).toHaveBeenCalledOnce();
  });

  it('advertises a single selection and rejects a multi-file paste without discarding files', () => {
    const onFileSelect = vi.fn();
    const { field } = setup({ withAttachments: true, onFileSelect });
    const file = new File(['a'], 'a.txt');

    expect(
      screen.getByRole('button', { name: 'Attach file' }),
    ).toHaveAccessibleDescription(/1 file/);
    fireEvent.paste(field, { clipboardData: { files: [file, file] } });
    expect(onFileSelect).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent('up to 1 file');
    fireEvent.paste(field, { clipboardData: { files: [file] } });
    expect(onFileSelect).toHaveBeenCalledExactlyOnceWith(file);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('opts into local files with one flag and appends dropped and pasted files in order', () => {
    const { field, send, props, container, rerender } = setup({
      withAttachments: true,
      value: '',
    });
    const picker =
      container.querySelector<HTMLInputElement>('input[type=file]')!;

    expect(picker.multiple).toBe(true);
    const files = ['first.txt', 'second.zip', 'third.pdf'].map(
      (name) => new File(['hello'], name),
    );

    fireEvent.change(picker, { target: { files: [files[0]] } });
    fireEvent.paste(field, { clipboardData: { files: [files[1]] } });
    fireEvent.dragOver(field, { dataTransfer: { types: ['Files'] } });
    expect(screen.getByText('Drop files here')).toBeVisible();
    fireEvent.drop(field, { dataTransfer: { files: [files[2]] } });
    expect(screen.queryByText('Drop files here')).toBeNull();
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove attachment second.zip' }),
    );
    fireEvent.click(send);
    expect(props.onSend).toHaveBeenCalledExactlyOnceWith({
      text: '',
      files: [files[0], files[2]],
    });
    expect(send).toBeDisabled();
    fireEvent.change(picker, { target: { files } });
    rerender(<ChatInput {...props} withAttachments={false} />);
    expect(screen.queryByRole('button', { name: 'Attach file' })).toBeNull();
    expect(send).toBeDisabled();
    rerender(<ChatInput {...props} />);
    expect(send).toBeDisabled();
  });

  it('keeps drops out of hidden threads, sidebars and nested chats', () => {
    const hidden = vi.fn();
    const visible = vi.fn();
    const props = {
      value: '',
      onValueChange: vi.fn(),
      onSend: vi.fn(),
      withAttachments: true,
    };

    render(
      <ChatContainer>
        <ChatSidebar>Inbox</ChatSidebar>
        <div hidden>
          <ChatInput {...props} onFilesSelect={hidden} />
        </div>
        <ChatContainer>Other chat</ChatContainer>
        <div>History</div>
        <ChatInput {...props} onFilesSelect={visible} />
      </ChatContainer>,
    );
    const files = [new File(['ok'], 'a.txt')];
    const dataTransfer = { types: ['Files'], files };

    for (const text of ['Inbox', 'Other chat']) {
      const target = screen.getByText(text);

      fireEvent.dragOver(target, { dataTransfer });
      expect(screen.queryByText('Drop files here')).toBeNull();
      fireEvent.drop(target, { dataTransfer });
    }

    expect(visible).not.toHaveBeenCalled();
    fireEvent.drop(screen.getByText('History'), { dataTransfer });
    fireEvent.drop(screen.getByRole('textbox'), { dataTransfer });
    expect(visible).toHaveBeenCalledTimes(2);
    expect(visible).toHaveBeenCalledWith(files);
    expect(hidden).not.toHaveBeenCalled();
  });

  it('respects cancelled drops and clears the drop prompt while disabled', () => {
    const onFilesSelect = vi.fn();
    const { field, rerender, props } = setup({
      withAttachments: true,
      onFilesSelect,
      onDrop: (event) => event.preventDefault(),
    });
    const dataTransfer = {
      types: ['Files'],
      files: [new File(['ok'], 'a.txt')],
    };

    fireEvent.drop(field, { dataTransfer });
    expect(onFilesSelect).not.toHaveBeenCalled();
    fireEvent.dragOver(field, { dataTransfer });
    expect(screen.getByText('Drop files here')).toBeVisible();
    rerender(<ChatInput {...props} disabled />);
    rerender(<ChatInput {...props} />);
    expect(screen.queryByText('Drop files here')).toBeNull();
  });

  it('rechecks the current limit before submitting an existing selection', () => {
    const { field, props, send, rerender } = setup({ withAttachments: true });
    const files = ['a.txt', 'b.txt'].map(
      (name) => new File(['ok'], name, { type: 'text/plain' }),
    );

    fireEvent.paste(field, { clipboardData: { files } });
    rerender(
      <ChatInput {...props} filePolicy={{ ...filePolicy, maxFiles: 1 }} />,
    );
    expect(send).toBeDisabled();
    expect(screen.getByRole('alert')).toHaveTextContent('up to 1 file');
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(props.onSend).not.toHaveBeenCalled();
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove attachment a.txt' }),
    );
    expect(screen.queryByRole('alert')).toBeNull();
    fireEvent.click(send);
    expect(props.onSend).toHaveBeenCalledExactlyOnceWith({
      text: props.value,
      files: [files[1]],
    });
  });

  it('blocks picker, paste and drop when explicitly disabled even with an upload handler', () => {
    const onFilesSelect = vi.fn();
    const { container, field } = setup({
      withAttachments: false,
      filePolicy,
      onFilesSelect,
    });
    const files = [new File(['ok'], 'a.txt')];

    fireEvent.paste(field, { clipboardData: { files } });
    fireEvent.drop(field, { dataTransfer: { files } });
    expect(onFilesSelect).not.toHaveBeenCalled();
    expect(container.querySelector('input[type=file]')).toBeNull();
    expect(field).not.toHaveAttribute('withattachments');
  });

  it('enforces count, type and size for local drafts and keeps previous selections', () => {
    const { send, container, props } = setup({
      withAttachments: true,
      filePolicy: { maxFiles: 2, maxBytes: 2, accept: ['.txt'] },
    });
    const picker = container.querySelector('input[type=file]')!;
    const ok = new File(['hi'], 'a.TXT');

    fireEvent.change(picker, { target: { files: [ok] } });
    fireEvent.change(picker, { target: { files: [ok, ok] } });
    expect(screen.getByRole('alert')).toHaveTextContent('up to 2 files');

    for (const invalid of [
      new File(['hello'], 'long.txt'),
      new File(['!'], 'unknown.bin'),
    ]) {
      fireEvent.change(picker, { target: { files: [invalid] } });
      expect(send).toBeDisabled();
      fireEvent.click(
        screen.getByRole('button', {
          name: 'Remove attachment ' + invalid.name,
        }),
      );
    }

    fireEvent.click(send);
    expect(props.onSend).toHaveBeenCalledExactlyOnceWith({
      text: props.value,
      files: [ok],
    });
  });

  it('keeps individual actions and sends all uploaded IDs with the quote, only when ready', () => {
    const onRemoveAttachment = vi.fn();
    const onRetryUpload = vi.fn();
    const { props, rerender, send } = setup({
      withAttachments: true,
      attachments: [ready, failed],
      onRemoveAttachment,
      onRetryUpload,
      replyTo,
    });

    expect(send).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: /Retry upload/ }));
    expect(onRetryUpload).toHaveBeenCalledWith(1);
    fireEvent.click(
      screen.getAllByRole('button', { name: /Remove attachment/ })[0],
    );
    expect(onRemoveAttachment).toHaveBeenCalledWith(0);
    rerender(
      <ChatInput
        {...props}
        attachments={[ready, { ...ready, file: { ...file, id: 'second' } }]}
      />,
    );
    fireEvent.click(send);
    expect(props.onSend).toHaveBeenCalledExactlyOnceWith({
      text: props.value,
      attachmentIds: [file.id, 'second'],
      replyToId: replyTo.id,
    });
  });

  it('identifies the repeated upload and clears the error after removal', () => {
    const duplicate = { ...ready, file: { ...file, name: 'copy.png' } };
    const onRemoveAttachment = vi.fn();
    const { props, rerender, send, field } = setup({
      attachments: [ready, duplicate],
      onRemoveAttachment,
      labels: { duplicateFile: 'Remove the repeated file' },
    });

    expect(send).toBeDisabled();
    expect(screen.getByRole('alert')).toHaveTextContent(
      'copy.png · Remove the repeated file',
    );
    expect(screen.queryByRole('button', { name: /Retry upload/ })).toBeNull();
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(props.onSend).not.toHaveBeenCalled();
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove attachment copy.png' }),
    );
    expect(onRemoveAttachment).toHaveBeenCalledWith(1);
    rerender(<ChatInput {...props} attachments={[ready]} />);
    expect(screen.queryByRole('alert')).toBeNull();
    fireEvent.click(send);
    expect(props.onSend).toHaveBeenCalledExactlyOnceWith({
      text: props.value,
      attachmentIds: [file.id],
    });
  });

  it('explains an implicit read-only field from a loose props wrapper', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    try {
      const props: ChatInputProps = { value: 'Locked', onSend: vi.fn() };
      const { rerender } = render(<ChatInput {...props} />);

      expect(screen.getByRole('textbox')).toHaveAttribute('readonly');
      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining('defaultValue'),
      );
      warn.mockClear();
      rerender(<ChatInput {...props} readOnly />);
      rerender(<ChatInput {...props} disabled />);
      expect(warn).not.toHaveBeenCalled();
    } finally {
      warn.mockRestore();
    }
  });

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

  it('drops failed thumbnails and allows a trusted preview origin', () => {
    const { container, props, rerender } = setup({ attachment: ready });

    fireEvent.error(container.querySelector('img')!);
    expect(container.querySelector('img')).toBeNull();
    expect(screen.getByText(file.name)).toBeVisible();
    const attachment = {
      ...ready,
      file: { ...file, url: 'https://files.example.test/1' },
    };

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
