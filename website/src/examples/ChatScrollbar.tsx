import { ChatScrollbar } from '@reglyph/chats';

type Variant = 'overlay' | 'custom track' | 'hidden' | 'short history';

export default function Updates({
  variant = 'overlay',
}: {
  variant?: Variant;
}) {
  const count = variant === 'short history' ? 1 : 20;
  const updates = Array.from({ length: count }, renderUpdate);
  const style = variant === 'custom track' ? customTrack : defaultTrack;

  return (
    <ChatScrollbar
      aria-label="Order updates"
      withScrollbar={variant !== 'hidden'}
      style={style}
    >
      {updates}
    </ChatScrollbar>
  );
}

function renderUpdate(_: unknown, index: number) {
  return (
    <div key={index} style={{ paddingBlock: 8 }}>
      Order #{index + 1} shipped
    </div>
  );
}

const defaultTrack = { maxHeight: 140, paddingInline: 12 };
const customTrack = {
  ...defaultTrack,
  '--rg-scrollbar-width': '8px',
  '--rg-scrollbar-track': 'var(--rg-surface-muted, #f3f4f6)',
  '--rg-scrollbar-thumb': 'var(--rg-accent, #3755cf)',
};
