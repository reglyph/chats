import type { Meta, StoryObj } from '@storybook/react-vite';
import { Avatar } from '../index.js';

const meta = {
  title: 'Components/Avatar',
  component: Avatar,
  args: { name: 'Ari Kim' },
  argTypes: {
    variant: {
      control: 'radio',
      options: ['circle', 'rounded', 'square'],
    },
  },
} satisfies Meta<typeof Avatar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Initials: Story = {};

export const Picture: Story = {
  args: {
    src: new URL('../../Image/__stories__/landscape.svg', import.meta.url).href,
    size: 64,
  },
};

export const Fallbacks: Story = {
  render: () => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <Avatar name="Ari Kim" />
      <Avatar name="Лиза" variant="rounded" />
      <Avatar
        name="Customer support"
        variant="square"
        fallback={<strong>24h</strong>}
      />
      <Avatar name="" />
    </div>
  ),
};

export const WithName: Story = {
  render: (args) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <Avatar {...args} decorative />
      <span>{args.name}</span>
    </div>
  ),
};
