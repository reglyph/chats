import { ChatScrollbar } from '@reglyph/chats';

type Variant = 'overlay' | 'custom track' | 'hidden' | 'short history';

export default function Updates({ variant = 'overlay' }: { variant?: Variant }) {
  const count = variant === 'short history' ? 1 : 20;
  const custom = variant === 'custom track';
  return (
    <ChatScrollbar
      aria-label="Order updates"
      withScrollbar={variant !== 'hidden'}
      style={{
        'maxHeight': 140,
        'paddingInline': 12,
        '--rg-scrollbar-width': custom ? '8px' : undefined,
        '--rg-scrollbar-track': custom ? 'var(--rg-surface-muted)' : undefined,
        '--rg-scrollbar-thumb': custom ? 'var(--rg-accent)' : undefined,
      }}
    >
      {Array.from({ length: count }, (_, i) => (
        <div key={i} style={{ paddingBlock: 8 }}>
          Order #{i + 1} shipped
        </div>
      ))}
    </ChatScrollbar>
  );
}
