import { useState } from 'react';
import { DialogList, Search } from '@reglyph/chats';

export default function FindContact({
  variant = 'search',
}: {
  variant?: 'search' | 'disabled';
}) {
  const { query, setQuery, active, select, matches, filtered } =
    useContactSearch();

  return (
    <div>
      <Search
        value={query}
        onValueChange={setQuery}
        disabled={variant === 'disabled'}
        placeholder="Find Alex or Sam"
      />
      <DialogList
        items={matches}
        activeId={active}
        onSelect={select}
        filtered={filtered}
      />
    </div>
  );
}

function useContactSearch() {
  const [query, setQuery] = useState('');
  const [active, select] = useState('b');
  const filter = query.trim().toLowerCase();
  const matches = contacts.filter(({ title }) =>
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

const contacts = [
  { id: 'a', title: 'Alex Kim', unreadCount: 2 },
  { id: 'b', title: 'Sam Reed', unreadCount: 0 },
];
