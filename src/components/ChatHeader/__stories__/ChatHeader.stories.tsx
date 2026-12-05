import type { Meta, StoryObj } from '@storybook/react-vite';
import { Avatar } from '../../Avatar/index.js';
import { ChatHeader } from '../index.js';

const meta = {
  title: 'Components/ChatHeader',
  component: ChatHeader,
  args: {
    heading: 'Taylor Reed',
    subtitle: 'Support',
    avatar: <Avatar decorative name="Taylor Reed" />,
  },
} satisfies Meta<typeof ChatHeader>;

export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Narrow: Story = {
  args: {
    heading: 'Alexandra Rivera-Kensington',
    actions: <a href="mailto:alex@example.org">Email</a>,
  },
  render: (args) => (
    <div style={{ maxWidth: 270 }}>
      <ChatHeader {...args} />
    </div>
  ),
};
