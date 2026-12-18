import type { Meta, StoryObj } from '@storybook/react-vite';
import { Avatar } from '../../Avatar/index.js';
import { AvatarGroup } from '../index.js';

const team = [
  'Mia Chen',
  'Sam Rivera',
  'Alex Morgan',
  'Taylor Reed',
  'Lee Ryan',
].map((name) => <Avatar name={name} key={name} />);

const meta = {
  title: 'Components/AvatarGroup',
  component: AvatarGroup,
  args: { children: team },
} satisfies Meta<typeof AvatarGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const SmallTeam: Story = { args: { children: team.slice(0, 2) } };
export const Custom: Story = {
  args: { limit: 1, formatRemaining: (count) => `and ${count} others` },
};
