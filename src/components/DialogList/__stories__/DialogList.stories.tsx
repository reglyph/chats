import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, fn } from 'storybook/test';
import { ChatContainer } from '../../ChatContainer/index.js';
import { ChatSidebar } from '../../ChatSidebar/index.js';
import { DialogCard } from '../../DialogCard/index.js';
import { Search } from '../../Search/index.js';
import { DialogList, type DialogListProps } from '../index.js';

function Inbox(props: DialogListProps) {
  const [activeId, setActiveId] = useState(props.activeId);
  const [query, setQuery] = useState('');
  const term = query.trim().toLowerCase();
  return (
    <ChatContainer theme="dark" style={{ maxWidth: 300 }}>
      <ChatSidebar>
        <Search value={query} onValueChange={setQuery} />
        <DialogList
          {...props}
          activeId={activeId}
          filtered={Boolean(term)}
          items={props.items.filter((item) =>
            item.title.toLowerCase().includes(term),
          )}
          onSelect={(id) => {
            setActiveId(id);
            props.onSelect(id);
          }}
        />
      </ChatSidebar>
    </ChatContainer>
  );
}

const meta = {
  title: 'Components/DialogList',
  component: DialogList,
  args: {
    items: [
      {
        id: 'a',
        title: 'Alex Morgan',
        status: 'online',
        preview: 'Ready to collect',
        updatedAt: '2026-03-04T11:32:00Z',
        unreadCount: 2,
      },
      { id: 'b', title: 'Guest', status: 'offline', unreadCount: 0 },
    ],
    activeId: 'a',
    onSelect: fn(),
    style: { maxWidth: 320 },
  },
} satisfies Meta<typeof DialogList>;

export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Loading: Story = { args: { items: [], loading: true } };
export const Empty: Story = { args: { items: [] } };
export const NoMatches: Story = { args: { items: [], filtered: true } };

export const FilterAndSelect: Story = {
  render: (args) => <Inbox {...args} />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: /Alex/ }));
    await userEvent.keyboard('{ArrowDown}{Enter}');
    await expect(
      canvas.getByRole('button', { current: true }),
    ).toHaveTextContent('Guest');
    await userEvent.type(canvas.getByRole('searchbox'), 'no such name');
    await expect(canvas.getByText('No matches')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Clear search' }));
    await expect(
      canvas.getByRole('button', { current: true }),
    ).toHaveTextContent('Guest');
  },
};

export const CustomCards: Story = {
  args: {
    renderCard: ({ cardProps, item, defaultNode }) =>
      item.id === 'a' ? (
        <DialogCard {...cardProps} badge="Pinned" />
      ) : (
        defaultNode
      ),
  },
};

export const Error: Story = {
  args: { items: [], error: 'Could not load conversations', onRetry: fn() },
};
