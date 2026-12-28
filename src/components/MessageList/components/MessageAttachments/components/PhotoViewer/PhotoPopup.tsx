import * as React from 'react';
import { visible } from '../../../../../../shared/focus/utils/visible.js';
import { ChatPopup } from '../../../../../ChatPopup/index.js';
import { message as bubble } from '../../../../../../shared/bem/blocks/message.js';

// Keep the original row and log even if the opening link is removed first.
export function PhotoPopup({
  anchor,
  ...props
}: React.ComponentProps<typeof ChatPopup>) {
  const panel = React.useRef<HTMLDivElement | null>(null);

  React.useLayoutEffect(() => {
    const row = anchor.closest<HTMLElement>('[data-message-id]');
    const log = anchor.closest<HTMLElement>('[role="log"]');

    return () => {
      const dialog = panel.current;

      if (!dialog?.matches(':focus-within')) return;

      // Wait until React has removed all of the affected tiles and any
      // host focus handlers have run. Never override an explicit destination.
      queueMicrotask(() => {
        const doc = dialog.ownerDocument;

        if (dialog.isConnected || doc.activeElement !== doc.body) return;

        const photo = row?.querySelector<HTMLElement>('.' + bubble('photo'));
        const target = [anchor, photo, log].find(
          (node) => node && visible(node),
        );

        target?.focus({ preventScroll: true });
      });
    };
  }, [anchor]);

  return (
    <ChatPopup
      {...props}
      anchor={anchor}
      onFocusCapture={(event) => {
        panel.current = event.currentTarget;
      }}
    />
  );
}
