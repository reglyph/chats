import { useState } from 'react';
import { ChatSidebar, DialogList, Search } from '@reglyph/chats';

export default function Inbox({
  variant = 'search',
}: {
  variant?: 'search' | 'browse';
}) {
  const searchable = variant === 'search';
  const { query, setQuery, active, select, matches, filtered } =
    useDialogSearch(searchable);

  return (
    <ChatSidebar>
      {searchable && (
        <Search
          value={query}
          onValueChange={setQuery}
          placeholder="Find Alex or Sam"
        />
      )}
      <DialogList
        items={matches}
        activeId={active}
        filtered={filtered}
        onSelect={select}
      />
    </ChatSidebar>
  );
}

function useDialogSearch(enabled: boolean) {
  const [query, setQuery] = useState('');
  const [active, select] = useState('returns');
  const filter = enabled ? query.trim().toLowerCase() : '';
  const matches = dialogs.filter(({ title }) =>
    title.toLowerCase().includes(filter),
  );

  return {
    query,
    setQuery,
    active,
    select,
    matches,
    filtered: filter.length > 0,
  };
}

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
