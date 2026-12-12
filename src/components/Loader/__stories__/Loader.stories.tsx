import type { Meta, StoryObj } from '@storybook/react-vite';
import { Loader } from '../index.js';

const meta = {
  title: 'Components/Loader',
  component: Loader,
  args: { label: 'Loading messages', style: { maxWidth: 360 } },
} satisfies Meta<typeof Loader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const EarlierMessages: Story = {
  args: { compact: true, label: 'Loading earlier messages' },
};
export const Custom: Story = {
  args: {
    children: <strong>Restoring conversation…</strong>,
    label: 'Restoring conversation',
  },
};
