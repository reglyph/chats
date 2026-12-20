import { Loader } from '@reglyph/chats';

type Variant = 'skeleton' | 'compact' | 'custom';

export default function Loading({
  variant = 'skeleton',
}: {
  variant?: Variant;
}) {
  const compact = variant === 'compact';
  return (
    <Loader
      label={compact ? 'Loading earlier messages' : 'Loading messages'}
      compact={compact}
    >
      {variant === 'custom' ? <strong>Restoring conversation…</strong> : null}
    </Loader>
  );
}
