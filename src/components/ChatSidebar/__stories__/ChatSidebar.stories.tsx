import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { ChatContainer } from '../../ChatContainer/index.js';
import { ChatHeader } from '../../ChatHeader/index.js';
import { Search } from '../../Search/index.js';
import { ChatSidebar, type ChatSidebarProps } from '../index.js';

function Sidebar(props: ChatSidebarProps) {
  const [query, setQuery] = useState('');

  return (
    <ChatContainer style={{ maxWidth: 320 }}>
      <ChatSidebar {...props}>
        <ChatHeader heading="Conversations" />
        <Search value={query} onValueChange={setQuery} />
        {props.children}
      </ChatSidebar>
    </ChatContainer>
  );
}

const meta = {
  title: 'Components/ChatSidebar',
  component: ChatSidebar,
  render: (args) => <Sidebar {...args} />,
} satisfies Meta<typeof ChatSidebar>;

export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {
  args: { children: <p style={{ marginInline: 16 }}>No conversations</p> },
};
