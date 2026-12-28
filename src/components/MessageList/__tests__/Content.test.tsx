import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import type { Attachment, Quote } from '../../Message/index.js';
import {
  MessageList,
  type ChatMessage,
  type MessageRenderProps,
} from '../index.js';

const original: ChatMessage = {
  id: 'local-1',
  type: 'outgoing',
  createdAt: '2026-03-04T20:30:00Z',
  text: 'Ready to collect',
  delivery: 'sent',
};
const quote: Quote = {
  state: 'available',
  id: 'server-1',
  author: 'Alex',
  excerpt: 'Ready to collect',
};
const photo: Attachment = {
  id: 'image-1',
  kind: 'image',
  name: 'entrance.jpg',
  alt: 'The south entrance',
  size: 1250000,
  url: '/images/entrance.jpg',
};
const answer: ChatMessage = {
  id: 'server-2',
  type: 'incoming',
  createdAt: '2026-03-04T20:35:00Z',
  text: 'Is this the right door?',
  replyTo: quote,
  attachment: photo,
};

it('distinguishes a reply by row key from opening a quote by server ID', () => {
  const onReply = vi.fn();
  const onOpenQuote = vi.fn();
  const { rerender } = render(
    <MessageList messages={[answer]} onOpenQuote={onOpenQuote} />,
  );
  const open = screen.getByRole('button', { name: 'Go to original message' });

  expect(open).toHaveAccessibleDescription('Alex Ready to collect');
  fireEvent.click(open);
  expect(onOpenQuote).toHaveBeenCalledWith('server-1');
  expect(screen.queryByRole('button', { name: 'Reply' })).toBeNull();

  rerender(
    <MessageList
      messages={[original, answer]}
      onReply={onReply}
      renderMeta={() => null}
      renderReplyButton={({ buttonProps }) => (
        <button {...buttonProps}>Respond here</button>
      )}
      canReply={(message) => message.type === 'outgoing'}
      labels={{ reply: 'Respond' }}
    />,
  );
  const respond = screen.getByRole('button', { name: 'Respond' });

  expect(respond).toHaveTextContent('Respond here');
  fireEvent.click(respond);
  expect(onReply).toHaveBeenCalledWith('local-1');
  expect(screen.getByText('Alex')).toBeVisible();
  expect(
    screen.queryByRole('button', { name: 'Go to original message' }),
  ).toBeNull();
});

it('hides reply actions on system, uncertain and unavailable messages', () => {
  const onReply = vi.fn();

  render(
    <MessageList
      messages={[
        { ...original, id: 'hidden', unavailable: true },
        { ...original, id: 'sending', delivery: 'sending' },
        { ...original, id: 'failed', delivery: 'failed' },
        { ...original, id: 'unknown', delivery: 'unknown' },
        {
          id: 'note',
          type: 'system',
          text: 'Note',
          createdAt: original.createdAt,
        },
        answer,
      ]}
      onReply={onReply}
    />,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Reply' }));
  expect(onReply).toHaveBeenCalledWith('server-2');
});

it('redacts unavailable content before rendering, including live announcements', () => {
  const customRow = vi.fn(({ defaultNode }: MessageRenderProps) => defaultNode);
  const renderBody = vi.fn(
    ({ defaultNode }: MessageRenderProps) => defaultNode,
  );
  const { container, rerender } = render(<MessageList messages={[]} />);

  rerender(
    <MessageList
      messages={[
        { ...answer, unavailable: true, author: { id: 'a', name: 'Alex' } },
      ]}
      renderMessage={customRow}
      renderBody={renderBody}
    />,
  );
  expect(
    within(screen.getByRole('log')).getByText('Message unavailable'),
  ).toBeVisible();
  expect(container.querySelector('[aria-live="polite"]')).toHaveTextContent(
    'Message unavailable',
  );
  expect(container).not.toHaveTextContent(/Alex|door|entrance|collect/);
  expect(screen.queryByRole('img')).toBeNull();
  expect(screen.queryByRole('link')).toBeNull();
  expect(renderBody).not.toHaveBeenCalled();
  const { message } = customRow.mock.lastCall![0];

  expect(message.text).toBe('');
  expect(message.attachment).toBeUndefined();
  expect(message.replyTo).toBeUndefined();

  rerender(
    <MessageList
      messages={[
        { ...answer, replyTo: { state: 'unavailable', id: quote.id } },
      ]}
      onOpenQuote={vi.fn()}
    />,
  );
  expect(screen.getByText('Original message unavailable')).toBeVisible();
  expect(container).not.toHaveTextContent(/Alex|collect/);
  expect(screen.queryByRole('button')).toBeNull();
  expect(screen.getByText(answer.text)).toBeVisible();
});

it('strips stale quote fields from both the custom row and quote', () => {
  const renderMessage = vi.fn(
    ({ defaultNode }: MessageRenderProps) => defaultNode,
  );
  const renderQuote = vi.fn(() => 'Removed');

  render(
    <MessageList
      messages={[{ ...answer, replyTo: { ...quote, state: 'unavailable' } }]}
      renderMessage={renderMessage}
      renderQuote={renderQuote}
    />,
  );
  const removed = { id: quote.id, state: 'unavailable' };

  expect(renderMessage.mock.lastCall![0].message.replyTo).toEqual(removed);
  expect(renderQuote).toHaveBeenCalledWith(
    expect.objectContaining({ quote: removed }),
  );
});

it('never passes previously visible content to renderers after revocation', () => {
  const { rerender } = render(<MessageList messages={[answer]} />);
  const renderBody = vi.fn(() => 'Unexpected body');
  const renderAttachment = vi.fn(() => 'Unexpected attachment');
  const renderQuote = vi.fn(() => 'Unexpected quote');

  rerender(
    <MessageList
      messages={[{ ...answer, unavailable: true }]}
      renderBody={renderBody}
      renderAttachment={renderAttachment}
      renderQuote={renderQuote}
    />,
  );
  expect(renderBody).not.toHaveBeenCalled();
  expect(renderAttachment).not.toHaveBeenCalled();
  expect(renderQuote).not.toHaveBeenCalled();
  expect(screen.getByRole('log')).toHaveTextContent('Message unavailable');
});

it('falls back to a safe file card on image failure and retries a changed URL', () => {
  const { rerender } = render(<MessageList messages={[answer]} />);
  const preview = screen.getByRole('img', { name: photo.alt });

  expect(preview).toHaveAttribute('src', photo.url);
  expect(screen.getByText('1.3 MB')).toBeVisible();
  fireEvent.error(preview);
  expect(screen.queryByRole('img')).toBeNull();
  expect(screen.getByText('Image preview unavailable')).toBeVisible();
  expect(screen.getByText(answer.text)).toBeVisible();
  const open = screen.getByRole('link', { name: 'Open entrance.jpg' });

  expect(open).toHaveAttribute('href', photo.url);
  expect(open).toHaveAttribute('rel', 'noopener noreferrer');
  rerender(
    <MessageList
      messages={[
        {
          ...answer,
          attachment: { ...photo, alt: '', url: 'blob:https://example.org/2' },
        },
      ]}
    />,
  );
  expect(screen.getByRole('img', { name: photo.name })).toBeVisible();
});

it.each([
  undefined,
  'javascript:alert(1)',
  '//files.example/42',
  'https://files.example/42',
])('keeps the filename and omits the preview and link for %s', (url) => {
  render(
    <MessageList
      messages={[{ ...answer, attachment: { ...photo, url } }]}
      labels={{ fileUnavailable: 'Access denied' }}
      renderAttachment={({ attachment, defaultNode }) =>
        attachment.url || defaultNode
      }
    />,
  );
  expect(screen.getByText(photo.name)).toBeVisible();
  expect(screen.getByText('Access denied')).toBeVisible();
  expect(screen.queryByRole('img')).toBeNull();
  expect(screen.queryByRole('link')).toBeNull();
});

it('honors origin changes, formats sizes and announces a file sent on its own', () => {
  const { container, rerender } = render(<MessageList messages={[]} />);
  const attachment: Attachment = {
    id: 'file-2',
    kind: 'file',
    name: 'order.txt',
    size: 100,
    url: 'https://files.example/42',
  };
  const messages = [{ ...answer, text: '', attachment }];

  rerender(
    <MessageList
      messages={messages}
      trustedAttachmentOrigins={['https://files.example']}
      formatFileSize={(size) => `${size} bytes`}
      labels={{ openFile: 'View' }}
    />,
  );
  expect(screen.getByRole('link', { name: 'View order.txt' })).toHaveAttribute(
    'href',
    attachment.url,
  );
  expect(screen.getByText('100 bytes')).toBeVisible();
  expect(container.querySelector('[aria-live="polite"]')).toHaveTextContent(
    'order.txt',
  );
  const urls = new Set<string | undefined>();

  rerender(
    <MessageList
      messages={messages}
      renderAttachment={({ attachment, defaultNode }) => {
        urls.add(attachment.url);

        return defaultNode;
      }}
    />,
  );
  expect(urls).toEqual(new Set([undefined]));
  expect(screen.queryByRole('link')).toBeNull();
  expect(screen.getByText('File unavailable')).toBeVisible();
});

it('keeps a superseded single file out of renderers and announcements', () => {
  const { container, rerender } = render(<MessageList messages={[]} />);
  const renderMessage = vi.fn(
    ({ defaultNode }: MessageRenderProps) => defaultNode,
  );

  rerender(
    <MessageList
      messages={[{ ...answer, attachments: [], text: '' }]}
      renderMessage={renderMessage}
    />,
  );
  expect(renderMessage.mock.lastCall![0].message.attachment).toBeUndefined();
  expect(container).not.toHaveTextContent(photo.name);
  expect(screen.queryByRole('img')).toBeNull();
});

it('skips photos omitted by a renderer when navigating the preview', () => {
  const attachments = [
    photo,
    { ...photo, id: 'hidden', name: 'hidden.jpg', url: '/hidden.jpg' },
    { ...photo, id: 'last', name: 'last.jpg', url: '/last.jpg' },
  ];

  render(
    <MessageList
      messages={[{ ...answer, attachments }]}
      renderAttachment={({ attachment, defaultNode }) =>
        attachment.id === 'hidden' ? null : defaultNode
      }
    />,
  );
  fireEvent.click(screen.getByRole('link', { name: 'Open entrance.jpg' }));
  const dialog = screen.getByRole('dialog');

  fireEvent.keyDown(dialog, { key: 'ArrowRight' });
  expect(dialog).toHaveAccessibleName('last.jpg');
  expect(dialog).toHaveTextContent('2 / 2');
  expect(within(dialog).getByRole('link')).toHaveAttribute('href', '/last.jpg');
});

it('filters every URL before rendering an album and closes a revoked preview', () => {
  const attachments = [
    photo,
    { ...photo, id: 'other', name: 'other.jpg', url: '/other.jpg' },
    {
      ...photo,
      id: 'blocked',
      name: 'blocked.jpg',
      url: 'https://files.example/42',
    },
  ];
  const row = { ...answer, attachment: undefined, attachments, text: '' };
  const renderMessage = vi.fn(
    ({ defaultNode }: MessageRenderProps) => defaultNode,
  );
  const { container, rerender } = render(<MessageList messages={[]} />);

  rerender(<MessageList messages={[row]} renderMessage={renderMessage} />);
  expect(
    renderMessage.mock.lastCall![0].message.attachments?.[2].url,
  ).toBeUndefined();
  expect(screen.getAllByRole('img')).toHaveLength(2);
  expect(screen.getByText('File unavailable')).toBeVisible();
  expect(container.querySelector('[aria-live="polite"]')).toHaveTextContent(
    'entrance.jpg, other.jpg, blocked.jpg',
  );
  fireEvent.click(screen.getByRole('link', { name: 'Open other.jpg' }));
  expect(screen.getByRole('dialog')).not.toHaveAttribute('aria-modal');
  rerender(
    <MessageList
      messages={[{ ...row, unavailable: true }]}
      renderMessage={renderMessage}
    />,
  );
  expect(renderMessage.mock.lastCall![0].message.attachments).toBeUndefined();
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(container).not.toHaveTextContent(/\.jpg/);
});

it('allows independent wrappers and replacements for text, quotes and files', () => {
  render(
    <MessageList
      messages={[answer]}
      renderBody={({ defaultNode }) => <strong>{defaultNode}</strong>}
      renderAttachment={({ attachment }) => <span>Photo {attachment.id}</span>}
      renderQuote={({ defaultNode }) => <blockquote>{defaultNode}</blockquote>}
    />,
  );
  expect(screen.getByText(answer.text).tagName).toBe('STRONG');
  expect(screen.getByText('Alex').closest('blockquote')).toHaveTextContent(
    original.text,
  );
  expect(screen.getByText('Photo image-1')).toBeVisible();
  expect(screen.queryByRole('img')).toBeNull();
});

it('updates only the viewer when browsing an album and closes it for a removed photo', () => {
  const other = { ...photo, id: 'other', name: 'other.jpg', url: '/other.jpg' };
  const doc = {
    id: 'pdf',
    name: 'receipt.pdf',
    kind: 'file',
    size: 15,
  } as const;
  const renderAttachment = vi.fn(
    ({ defaultNode }: MessageRenderProps) => defaultNode,
  );
  const album = (attachments: Attachment[]) => (
    <MessageList
      messages={[{ ...answer, attachments }]}
      renderAttachment={renderAttachment}
    />
  );
  const { rerender } = render(album([photo, other, doc]));

  expect(renderAttachment).toHaveBeenCalledTimes(3);
  renderAttachment.mockClear();

  const trigger = screen.getByRole('link', { name: 'Open entrance.jpg' });

  fireEvent.click(trigger);
  const dialog = screen.getByRole('dialog');

  fireEvent.keyDown(dialog, { key: 'ArrowLeft' });
  expect(dialog).toHaveAccessibleName(other.name);
  fireEvent.keyDown(dialog, { key: 'Escape' });
  expect(trigger).toHaveFocus();
  expect(renderAttachment).not.toHaveBeenCalled();

  fireEvent.click(trigger);
  rerender(album([other, doc]));
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(screen.queryByText(photo.name)).toBeNull();
});

it.each(['active', 'anchor', 'all', 'outside'])(
  'returns focus to a surviving album control when replacing %s photos',
  async (change) => {
    const other = { ...photo, id: 'b', name: 'b.jpg', url: '/b.jpg' };
    const last = { ...photo, id: 'c', name: 'c.jpg', url: '/c.jpg' };
    const album = (attachments: Attachment[]) => (
      <>
        <button>Host</button>
        <MessageList
          messages={[{ ...answer, attachment: undefined, attachments }]}
        />
      </>
    );
    const { rerender } = render(album([photo, other, last]));
    const trigger = screen.getByRole('link', { name: 'Open entrance.jpg' });

    fireEvent.click(trigger);
    const dialog = screen.getByRole('dialog');

    fireEvent.keyDown(dialog, { key: 'ArrowRight' });
    expect(dialog).toHaveAccessibleName(other.name);
    const host = screen.getByRole('button', { name: 'Host' });

    if (change === 'outside') host.focus();
    if (change === 'anchor') {
      rerender(album([other, last]));
      expect(dialog).toHaveFocus();
      fireEvent.keyDown(dialog, { key: 'Escape' });
    } else {
      rerender(album(change === 'all' ? [] : [photo, last]));
    }

    expect(screen.queryByRole('dialog')).toBeNull();
    const target =
      change === 'active'
        ? trigger
        : change === 'anchor'
          ? screen.getByRole('link', { name: 'Open b.jpg' })
          : change === 'all'
            ? screen.getByRole('log')
            : host;

    await waitFor(() => expect(target).toHaveFocus());
  },
);

it('can replace message metadata without rerendering a stable attachment', () => {
  const messages = [answer];
  const renderAttachment = vi.fn(
    ({ defaultNode }: MessageRenderProps) => defaultNode,
  );
  const props = { messages, renderAttachment };
  const { rerender } = render(
    <MessageList {...props} renderMeta={() => 'Original status'} />,
  );

  expect(screen.getByText('Original status')).toBeVisible();
  expect(renderAttachment).toHaveBeenCalledOnce();
  const link = screen.getByRole('link', { name: 'Open entrance.jpg' });

  rerender(<MessageList {...props} renderMeta={() => 'Updated status'} />);
  expect(screen.getByText('Updated status')).toBeVisible();
  expect(screen.getByRole('link', { name: 'Open entrance.jpg' })).toBe(link);
  expect(renderAttachment).toHaveBeenCalledOnce();
});
