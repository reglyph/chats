import { useState } from 'react';
import { ChatSidebar, DialogList, Search } from '@reglyph/chats';

const dialogs = [
  {
    id: 'orders',
    title: 'Alex Kim',
    preview: 'Can I pick up my order?',
    unreadCount: 2,
  },
  {
    id: 'returns',
    title: 'Sam Reed',
    preview: 'Thanks for the return label.',
    unreadCount: 0,
  },
];

export default function Inbox({
  variant = 'search',
}: {
  variant?: 'search' | 'browse';
}) {
  const [query, setQuery] = useState('');
  const [active, select] = useState('returns');
  const filter = variant === 'search' ? query.trim().toLowerCase() : '';
  const matches = dialogs.filter(({ title }) =>
    title.toLowerCase().includes(filter),
  );
  return (
    <ChatSidebar>
      {variant === 'search' && (
        <Search
          value={query}
          onValueChange={setQuery}
          placeholder="Find Alex or Sam"
        />
      )}
      <DialogList
        items={matches}
        activeId={active}
        filtered={Boolean(filter)}
        onSelect={select}
      />
    </ChatSidebar>
  );
}
