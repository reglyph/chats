import type { Meta, StoryObj } from '@storybook/react-vite';
import { Status } from '../index.js';

const meta = {
  title: 'Components/Status',
  component: Status,
  args: { status: 'online' },
} satisfies Meta<typeof Status>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Offline: Story = { args: { status: 'offline' } };
export const DoNotDisturb: Story = { args: { status: 'dnd' } };
export const Custom: Story = {
  args: { label: 'Available for support', indicator: '✓' },
};
