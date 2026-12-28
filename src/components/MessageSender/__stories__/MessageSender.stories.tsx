import type { Meta, StoryObj } from '@storybook/react-vite';
import { MessageSender } from '../index.js';
const meta = {
  title: 'Components/Message/Sender',
  component: MessageSender,
} satisfies Meta<typeof MessageSender>;

export default meta;
export const Default: StoryObj<typeof meta> = { args: { name: 'Alex' } };
