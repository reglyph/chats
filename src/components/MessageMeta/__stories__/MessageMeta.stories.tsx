import type { Meta, StoryObj } from '@storybook/react-vite';
import { MessageMeta } from '../index.js';
const meta = {
  title: 'Components/Message/Meta',
  component: MessageMeta,
} satisfies Meta<typeof MessageMeta>;

export default meta;
export const Default: StoryObj<typeof meta> = { args: { children: 'Sent' } };
