import type { Meta, StoryObj } from '@storybook/react-vite';
import { MessageBody } from '../index.js';
const meta = {
  title: 'Components/Message/Body',
  component: MessageBody,
} satisfies Meta<typeof MessageBody>;

export default meta;
export const Default: StoryObj<typeof meta> = { args: { children: 'Hello' } };
