import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, fn, mocked, waitFor } from 'storybook/test';
import {
  ChatInput,
  type ChatInputProps,
  type SendPayload,
  type SendButtonRenderProps,
} from '../index.js';

const receipt = {
  id: 'receipt',
  name: 'order-17-confirmation-and-delivery-instructions.txt',
  kind: 'file',
  size: 1430,
} as const;
const replyTo = {
  state: 'available',
  id: 'server-17',
  author: 'River',
  excerpt: 'Could you share your receipt?',
} as const;

// The host and the composer must agree on when to clear the draft.
function accepted(result: unknown) {
  if (typeof Response !== 'undefined' && result instanceof Response)
    return result.ok;

  return result !== false;
}

function ControlledExample(props: ChatInputProps) {
  const { draft, edit, sendMessage } = useControlledDraft(props);

  return (
    <ChatInput
      {...props}
      value={draft}
      onValueChange={edit}
      onSend={sendMessage}
    />
  );
}

function useControlledDraft(props: ChatInputProps) {
  const [draft, setDraft] = useState(props.value ?? '');

  function edit(text: string) {
    setDraft(text);
    props.onValueChange?.(text);
  }

  async function sendMessage(payload: SendPayload) {
    const result = await props.onSend(payload);

    if (accepted(result)) setDraft('');

    return result;
  }

  return { draft, edit, sendMessage };
}

const filePolicy = { accept: ['text/plain'], maxBytes: 2 * 1024 * 1024 };

function UploadExample(props: ChatInputProps) {
  const upload = useReceiptUpload(props);

  return (
    <ChatInput
      {...props}
      filePolicy={filePolicy}
      attachment={upload.attachment}
      replyTo={upload.quote}
      onClearReply={upload.clearReply}
      onRemoveAttachment={upload.removeFile}
      onRetryUpload={upload.retry}
      onFileSelect={upload.selectFile}
      onSend={upload.sendMessage}
    />
  );
}

// Simulate a single local upload without sending Storybook files over the network.
function useReceiptUpload(props: ChatInputProps) {
  const [attachment, setAttachment] = useState(props.attachment);
  const [quote, setQuote] = useState(props.replyTo);

  function clearReply() {
    setQuote(undefined);
  }

  function removeFile() {
    setAttachment(undefined);
  }

  function retry() {
    setAttachment({ state: 'ready', file: receipt });
  }

  function selectFile({ name, size, type }: File) {
    if (
      !filePolicy.accept.includes(type) ||
      !size ||
      size > filePolicy.maxBytes
    ) {
      setAttachment({
        state: 'failed',
        name,
        retryable: false,
        error: 'Choose a nonempty plain text file up to 2 MiB.',
      });

      return;
    }

    setAttachment({ state: 'ready', file: { ...receipt, name, size } });
  }

  async function sendMessage(payload: SendPayload) {
    const result = await props.onSend(payload);

    if (accepted(result)) {
      clearReply();
      removeFile();
    }

    return result;
  }

  return {
    attachment,
    quote,
    clearReply,
    removeFile,
    retry,
    selectFile,
    sendMessage,
  };
}

function renderSendButton({ buttonProps }: SendButtonRenderProps) {
  return <button {...buttonProps}>{buttonProps['aria-label']}</button>;
}

const meta = {
  title: 'Components/ChatInput',
  component: ChatInput,
  args: { onSend: fn() },
  parameters: { controls: { exclude: ['value'] } },
  render: (args) => <ChatInput key={args.defaultValue} {...args} />,
} satisfies Meta<typeof ChatInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, userEvent, args }) => {
    const field = canvas.getByRole('textbox');

    await userEvent.type(field, 'Hello!{Enter}');
    await expect(args.onSend).toHaveBeenCalledWith({ text: 'Hello!' });
    await expect(field).toHaveValue('');
  },
};

export const Controlled: Story = {
  args: { value: 'Draft from the app', onValueChange: fn() },
  parameters: { controls: { exclude: ['defaultValue'] } },
  render: (args) => <ControlledExample key={args.value} {...args} />,
  play: async ({ canvas, userEvent, args }) => {
    const field = canvas.getByRole('textbox');

    mocked(args.onSend).mockResolvedValueOnce(
      new Response(null, { status: 409 }),
    );
    await userEvent.type(field, '!{Enter}');
    await expect(args.onValueChange).toHaveBeenCalledWith(
      'Draft from the app!',
    );
    await expect(await canvas.findByRole('alert')).toHaveTextContent(
      'Could not send',
    );
    await expect(field).toHaveValue('Draft from the app!');
    await userEvent.type(field, '{Enter}');
    await expect(args.onSend).toHaveBeenCalledTimes(2);
    await expect(args.onSend).toHaveBeenLastCalledWith({
      text: 'Draft from the app!',
    });
    await expect(field).toHaveValue('');
  },
};

export const FormReset: Story = {
  args: { defaultValue: 'Start here' },
  render: (args) => (
    <form>
      <ChatInput key={args.defaultValue} {...args} />
      <button type="reset">Reset</button>
    </form>
  ),
  play: async ({ canvas, userEvent, args }) => {
    const field = canvas.getByRole('textbox');

    await userEvent.type(field, ' and keep typing');
    await expect(field).toHaveValue('Start here and keep typing');
    await userEvent.click(canvas.getByRole('button', { name: 'Reset' }));
    await waitFor(() => expect(field).toHaveValue('Start here'));
    await expect(args.onSend).not.toHaveBeenCalled();
  },
};

export const AutoFocus: Story = {
  args: { autoFocus: true },
};

export const WithAttachments: Story = {
  args: { withAttachments: true, defaultValue: 'Photos from the trip' },
};

export const Multiline: Story = {
  args: { defaultValue: 'Could you check my order?\nThe number is 1234.' },
};

export const Disabled: Story = {
  args: { disabled: true, defaultValue: 'Waiting for a connection' },
};

export const Rejected: Story = {
  args: {
    defaultValue: 'Is my order ready?',
    error: 'Could not send. Try again.',
    onSend: fn(() => false),
  },
  play: async ({ canvas, userEvent, args }) => {
    const field = canvas.getByRole('textbox');

    await userEvent.type(field, '{Enter}');
    await expect(args.onSend).toHaveBeenCalledWith({
      text: 'Is my order ready?',
    });
    await expect(field).toHaveValue('Is my order ready?');
  },
};

export const ReplyWithFile: Story = {
  args: {
    defaultValue: 'Here is my receipt.',
    replyTo,
    attachment: { state: 'ready', file: receipt },
  },
  render: (args) => <UploadExample {...args} />,
};

export const RetryReplyWithFile: Story = {
  ...ReplyWithFile,
  play: async ({ canvas, userEvent, args }) => {
    mocked(args.onSend).mockResolvedValueOnce(
      new Response(null, { status: 500 }),
    );
    const field = canvas.getByRole('textbox');
    const payload = {
      text: 'Here is my receipt.',
      replyToId: replyTo.id,
      attachmentId: receipt.id,
    };

    await userEvent.type(field, '{Enter}');
    await expect(await canvas.findByRole('alert')).toHaveTextContent(
      'Could not send',
    );
    await expect(field).toHaveValue(payload.text);
    await expect(args.onSend).toHaveBeenNthCalledWith(1, payload);
    await userEvent.type(field, '{Enter}');
    await expect(args.onSend).toHaveBeenNthCalledWith(2, payload);
    await expect(field).toHaveValue('');
    await expect(
      canvas.queryByRole('button', { name: 'Cancel reply' }),
    ).not.toBeInTheDocument();
    await expect(
      canvas.queryByRole('button', { name: 'Remove attachment' }),
    ).not.toBeInTheDocument();
  },
};

export const Uploading: Story = {
  args: { attachment: { state: 'uploading', name: receipt.name } },
  render: (args) => <UploadExample {...args} />,
};

export const RetryUpload: Story = {
  args: {
    replyTo,
    attachment: {
      state: 'failed',
      name: receipt.name,
      error: 'Connection lost.',
    },
  },
  render: (args) => (
    <div style={{ maxInlineSize: 320 }}>
      <UploadExample {...args} />
    </div>
  ),
};

export const UnavailableOriginal: Story = {
  args: {
    defaultValue: 'Let me send the receipt again.',
    replyTo: { id: 'server-17', state: 'unavailable' },
  },
  render: (args) => <UploadExample {...args} />,
};

export const CustomButton: Story = {
  args: {
    'defaultValue': 'Thank you!',
    'aria-label': 'Your message',
    'placeholder': 'Write a reply…',
    'sendLabel': 'Send reply',
    'renderSendButton': renderSendButton,
  },
};
