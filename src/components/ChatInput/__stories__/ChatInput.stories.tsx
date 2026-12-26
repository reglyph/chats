import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { fn } from 'storybook/test';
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

function Example(props: ChatInputProps) {
  const [draft, setDraft] = useState(props.value);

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
        if (props.error || accepted === false) return false;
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
    <Example
      {...props}
      filePolicy={{ accept: ['text/plain'], maxBytes }}
      attachment={attachment}
      replyTo={quote}
      onClearReply={() => setQuote(undefined)}
      onRemoveAttachment={() => setAttachment(undefined)}
      onRetryUpload={() => setAttachment({ state: 'ready', file: receipt })}
      onFileSelect={({ name, size, type }) => {
        if (type !== 'text/plain' || size > maxBytes) {
          setAttachment({
            state: 'failed',
            name,
            retryable: false,
            error: 'Choose a plain text file up to 2 MiB.',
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
  args: { value: '', onValueChange: fn(), onSend: fn() },
  render: (args) => <Example key={args.value} {...args} />,
} satisfies Meta<typeof ChatInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const AutoFocus: Story = {
  args: { autoFocus: true },
};

export const WithAttachments: Story = {
  args: { withAttachments: true, value: 'Photos from the trip' },
};

export const Multiline: Story = {
  args: { value: 'Could you check my order?\nThe number is 1234.' },
};

export const Disabled: Story = {
  args: { disabled: true, value: 'Waiting for a connection' },
};

export const Rejected: Story = {
  args: { value: 'Is my order ready?', error: 'Could not send. Try again.' },
};

export const ReplyWithFile: Story = {
  args: {
    value: 'Here is my receipt.',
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
    value: 'Let me send the receipt again.',
    replyTo: { id: 'server-17', state: 'unavailable' },
  },
  render: (args) => <UploadExample {...args} />,
};

export const CustomButton: Story = {
  args: {
    'value': 'Thank you!',
    'aria-label': 'Your message',
    'placeholder': 'Write a reply…',
    'sendLabel': 'Send reply',
    'renderSendButton': ({ buttonProps }) => (
      <button {...buttonProps}>{buttonProps['aria-label']}</button>
    ),
  },
};
