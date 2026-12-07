import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { fn } from 'storybook/test';
import { ChatInput, type ChatInputProps } from '../index.js';

function Example(props: ChatInputProps) {
  const [draft, setDraft] = useState(props.value);

  return (
    <ChatInput
      {...props}
      value={draft}
      onValueChange={(text) => {
        setDraft(text);
        props.onValueChange(text);
      }}
      onSend={(payload) => {
        props.onSend(payload);
        if (!props.error) setDraft('');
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

export const Multiline: Story = {
  args: { value: 'Could you check my order?\nThe number is 1234.' },
};

export const Disabled: Story = {
  args: { disabled: true, value: 'Waiting for a connection' },
};

export const Rejected: Story = {
  args: { value: 'Is my order ready?', error: 'Could not send. Try again.' },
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
