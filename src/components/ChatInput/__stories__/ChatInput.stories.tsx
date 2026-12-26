import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, fn, waitFor } from 'storybook/test';
import { ChatInput, type ChatInputProps } from '../index.js';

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

function ControlledExample(props: ChatInputProps) {
  const [draft, setDraft] = useState(props.value ?? '');

  return (
    <ChatInput
      {...props}
      value={draft}
      onValueChange={(text) => {
        setDraft(text);
        props.onValueChange?.(text);
      }}
      onSend={async (payload) => {
        const accepted = await props.onSend(payload);
        if (accepted === false) return false;
        setDraft('');
        return true;
      }}
    />
  );
}

// Simulate a single local upload without sending Storybook files over the network.
function UploadExample(props: ChatInputProps) {
  const [attachment, setAttachment] = useState(props.attachment);
  const [quote, setQuote] = useState(props.replyTo);
  const maxBytes = 2 * 1024 * 1024;
  return (
    <ChatInput
      {...props}
      filePolicy={{ accept: ['text/plain'], maxBytes }}
      attachment={attachment}
      replyTo={quote}
      onClearReply={() => setQuote(undefined)}
      onRemoveAttachment={() => setAttachment(undefined)}
      onRetryUpload={() => setAttachment({ state: 'ready', file: receipt })}
      onFileSelect={({ name, size, type }) => {
        if (type !== 'text/plain' || !size || size > maxBytes) {
          setAttachment({
            state: 'failed',
            name,
            retryable: false,
            error: 'Choose a nonempty plain text file up to 2 MiB.',
          });
        } else {
          setAttachment({ state: 'ready', file: { ...receipt, name, size } });
        }
      }}
      onSend={async (payload) => {
        if ((await props.onSend(payload)) === false) return false;
        setQuote(undefined);
        setAttachment(undefined);
        return true;
      }}
    />
  );
}

const meta = {
  title: 'Components/ChatInput',
  component: ChatInput,
  args: { onSend: fn() },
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
  render: (args) => <ControlledExample key={args.value} {...args} />,
  play: async ({ canvas, userEvent, args }) => {
    const field = canvas.getByRole('textbox');
    await userEvent.type(field, '!{Enter}');
    await expect(args.onValueChange).toHaveBeenCalledWith(
      'Draft from the app!',
    );
    await expect(args.onSend).toHaveBeenCalledWith({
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
    'renderSendButton': ({ buttonProps }) => (
      <button {...buttonProps}>{buttonProps['aria-label']}</button>
    ),
  },
};
