import type { Meta, StoryObj } from '@storybook/react-vite';
import { MessageTime } from '../index.js';
const meta = {
  title: 'Components/Message/Time',
  component: MessageTime,
} satisfies Meta<typeof MessageTime>;

export default meta;
export const Default: StoryObj<typeof meta> = {
  args: { dateTime: '2026-01-02T03:04:00Z' },
};
