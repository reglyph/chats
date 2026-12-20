import { useState } from 'react';
import { DialogCard } from '@reglyph/chats';

type Variant = 'default' | 'error';

export default function Ticket({ variant = 'default' }: { variant?: Variant }) {
  const [active, setActive] = useState(false);
  return (
    <DialogCard
      item={{
        id: 'orders',
        title: 'Alex Kim',
        preview: 'Can I pick up my order?',
        unreadCount: active ? 0 : 2,
        status: 'online',
      }}
      active={active}
      onSelect={() => setActive(true)}
      error={variant === 'error' ? 'Conversation unavailable' : undefined}
    />
  );
}
