import { useLayoutEffect, useRef, useState } from 'react';
import { ChatSidebar, DialogList, Search } from '@reglyph/chats';
import type { Inbox } from '../../integration/reference/inbox';
import { personal } from './data';

interface AgentInboxProps {
  snapshot: ReturnType<Inbox['getSnapshot']>;
  onRetry: () => void;
  activeId: string;
  onSelect: (id: string) => void;
  narrow: boolean;
  listOnly: boolean;
}

export function AgentInbox({
  snapshot: { items, loading, error },
  onRetry,
  activeId,
  onSelect,
  narrow,
  listOnly,
}: AgentInboxProps) {
  const [query, setQuery] = useState('');
  const search = useRef<HTMLInputElement>(null);
  const term = query.trim().toLowerCase();
  const matches = items
    .filter((item) => item.title.toLowerCase().includes(term))
    .map((item) =>
      item.id === 'a' ? { ...item, avatarUrl: personal.avatar } : item,
    );

  useLayoutEffect(() => {
    if (!listOnly) return;
    search.current?.focus({ preventScroll: true });
  }, [listOnly]);

  return (
    <ChatSidebar
      className={narrow ? 'inbox narrow' : 'inbox'}
      hidden={narrow && !listOnly}
    >
      <div className="inbox-tools">
        <h2>Inbox</h2>
        <Search
          ref={search}
          aria-description="Use the arrow keys to browse conversations, Enter to open and Escape to return to search."
          value={query}
          onValueChange={setQuery}
        />
      </div>
      <DialogList
        items={matches}
        activeId={activeId}
        onSelect={onSelect}
        filtered={!!term}
        loading={loading}
        error={error && 'Could not load conversations.'}
        onRetry={error?.retryable ? onRetry : undefined}
      />
    </ChatSidebar>
  );
}
