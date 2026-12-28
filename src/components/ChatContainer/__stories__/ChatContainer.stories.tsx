import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { ChatContainer } from '../index.js';
import { ReplyExample } from './ReplyExample.js';
import { Conversation } from './Conversation.js';

const meta = {
  title: 'Components/ChatContainer',
  component: ChatContainer,
  render: (args) => <Conversation {...args} />,
} satisfies Meta<typeof ChatContainer>;

export default meta;
type Story = StoryObj<typeof meta>;
export const Light: Story = { args: { theme: 'light' } };
export const Dark: Story = { args: { theme: 'dark' } };
export const FirstMessage: Story = {
  args: { theme: 'dark', style: { width: '100%', maxWidth: 320 } },
  play: async ({ canvas, userEvent }) => {
    const field = canvas.getByRole('textbox', { name: 'Message' });

    await userEvent.click(field);
    await userEvent.keyboard('{Enter}');
    await expect(canvas.getByRole('log')).toHaveTextContent('Thanks!');
    await expect(field).toHaveValue('');
    await expect(field).toHaveFocus();
  },
};
export const BuiltInReplies: Story = {
  args: { height: 400, style: { width: '100%', maxWidth: 320 } },
  render: (args) => <ReplyExample {...args} />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Reply' }));
    const field = canvas.getByRole('textbox');

    await expect(field).toHaveFocus();
    await userEvent.keyboard('Thank you!{Enter}');
    await expect(field).toHaveValue('');
    await expect(canvas.getByTestId('payload')).toHaveTextContent(
      '"replyToId": "order"',
    );
    await expect(
      canvas.getAllByText('Your headphones are ready for pickup.'),
    ).toHaveLength(2);
  },
};
export const Themes: Story = {
  render: () => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
      <Conversation aria-label="Default" />
      <Conversation
        aria-label="Shop"
        style={{
          '--rg-accent': '#6648c8',
          '--rg-radius-message': '12px',
          '--rg-group-gap': '12px',
        }}
      />
      <Conversation aria-label="Orders" style={{ '--rg-accent': '#c03255' }} />
      <Conversation aria-label="Night" theme="dark" />
    </div>
  ),
};
