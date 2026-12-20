import { ChatScrollbar } from '@reglyph/chats';

type Variant = 'thin' | 'custom track' | 'short history';

export default function Updates({ variant = 'thin' }: { variant?: Variant }) {
  const count = variant === 'short history' ? 1 : 20;
  return (
    <ChatScrollbar
      aria-label="Order updates"
      style={{
        maxHeight: 140,
        paddingInline: 12,
        scrollbarWidth: variant === 'custom track' ? 'auto' : 'thin',
        scrollbarColor:
          variant === 'custom track'
            ? 'var(--rg-accent) var(--rg-surface-muted)'
            : undefined,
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
