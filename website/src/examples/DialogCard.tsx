import { useState } from 'react';
import { DialogCard, type DialogSummary } from '@reglyph/chats';

type Variant = 'default' | 'error';

export default function Ticket({ variant = 'default' }: { variant?: Variant }) {
  const [active, setActive] = useState(false);
  const item = { ...order, unreadCount: active ? 0 : order.unreadCount };
  const error = variant === 'error' ? 'Conversation unavailable' : undefined;

  function selectOrder() {
    setActive(true);
  }

  return (
    <DialogCard
      item={item}
      active={active}
      onSelect={selectOrder}
      error={error}
    />
  );
}

const order: DialogSummary = {
  id: 'orders',
  title: 'Alex Kim',
  preview: 'Can I pick up my order?',
  unreadCount: 2,
  status: 'online',
};
