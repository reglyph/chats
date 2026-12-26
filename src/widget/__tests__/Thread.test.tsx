import { act, fireEvent, render, screen } from '@testing-library/react';
import {
  forwardRef,
  Profiler,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { expect, it, vi } from 'vitest';
import {
  ChatContainer,
  type ChatInputProps,
  type MessageListProps,
} from '../../index.js';
import { record, setup } from '../../client/__tests__/fixture.js';
import { Thread } from '../components/Thread/Thread.js';
import { widgetLabels } from '../constants/labels.js';

// Observe public render slots without replacing the real list, input or client.
const slots = vi.hoisted(() => {
  const probe = () =>
    vi.fn(({ defaultNode }: { defaultNode: ReactNode }) => defaultNode);
  return {
    inputCommit: vi.fn(),
    body: probe(),
    file: probe(),
    quote: probe(),
    send: probe(),
    picker: probe(),
  };
});

vi.mock('../../index.js', async (importOriginal) => {
  const library = await importOriginal<typeof import('../../index.js')>();
  return {
    ...library,
    MessageList: forwardRef<HTMLDivElement, MessageListProps>((props, ref) => (
      <library.MessageList {...props} ref={ref} renderBody={slots.body} />
    )),
    ChatInput: forwardRef<HTMLTextAreaElement, ChatInputProps>((props, ref) => (
      <Profiler id="input" onRender={slots.inputCommit}>
        <library.ChatInput
          {...props}
          ref={ref}
          renderReply={slots.quote}
          renderAttachment={slots.file}
          renderAttachButton={slots.picker}
          renderSendButton={slots.send}
        />
      </Profiler>
    )),
  };
});

it('isolates typing from history and previews and updates one revised row', async () => {
  const client = setup({
    openSession: async () => ({
      viewerId: 'visitor',
      dialogId: 'a',
      filePolicy: { accept: ['text/plain'], maxFiles: 3, maxBytes: 1024 },
    }),
    history: async () => ({
      items: [
        record(1),
        record(2),
        record(3, {
          senderId: 'agent',
          attachment: {
            id: 'manual',
            kind: 'file',
            name: 'manual.pdf',
            size: 48,
          },
        }),
      ],
      before: null,
      after: 'a',
    }),
    changes: async () => ({
      items: [record(2, { version: 2, body: 'Corrected' })],
      after: 'b',
    }),
    upload: async (file) => ({
      id: file.name,
      name: file.name,
      size: file.size,
      kind: 'file',
    }),
  });
  const anchors = new Map();
  function View({ labels = widgetLabels }: { labels?: typeof widgetLabels }) {
    const state = useSyncExternalStore(client.subscribe, client.getSnapshot);
    return (
      <ChatContainer>
        <Thread
          client={client}
          state={state}
          connected={false}
          uploads
          labels={labels}
          anchors={anchors}
        />
      </ChatContainer>
    );
  }

  await client.connect();
  const { unmount, rerender } = render(<View />);
  const field = screen.getByRole('textbox');
  slots.body.mockClear();
  fireEvent.change(field, { target: { value: 'x' } });
  expect(slots.body).not.toHaveBeenCalled();
  fireEvent.click(screen.getAllByRole('button', { name: 'Reply' })[0]);
  await act(async () =>
    client.selectFiles([new File(['data'], 'a.txt', { type: 'text/plain' })]),
  );
  expect(screen.getByText('a.txt')).toBeVisible();
  for (const slot of [slots.file, slots.quote, slots.send, slots.picker]) {
    expect(slot).toHaveBeenCalled();
    slot.mockClear();
  }
  slots.inputCommit.mockClear();
  fireEvent.change(field, { target: { value: 'New draft' } });
  expect(client.getSnapshot().draft).toBe('New draft');
  expect(slots.inputCommit).toHaveBeenCalledOnce();
  slots.inputCommit.mockClear();
  for (const slot of Object.values(slots)) expect(slot).not.toHaveBeenCalled();

  await act(async () => client.poll());
  expect(screen.getByText('Corrected')).toBeVisible();
  expect(slots.body).toHaveBeenCalledOnce();
  expect(slots.inputCommit).not.toHaveBeenCalled();
  expect(screen.getByText('manual.pdf')).toBeVisible();
  expect(slots.file).not.toHaveBeenCalled();
  expect(field).toHaveValue('New draft');

  rerender(<View labels={{ ...widgetLabels, you: 'Me', heading: 'Sales' }} />);
  expect(screen.getByText('Replying to Me')).toBeVisible();
  expect(screen.getByRole('log')).toHaveTextContent('Sales');
  expect(field).toHaveValue('New draft');
  unmount();
  client.dispose();
});
