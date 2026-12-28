import * as React from 'react';

export interface PopupProps extends React.HTMLAttributes<HTMLDivElement> {
  anchor: HTMLElement;
  dismiss: () => void;
  placement?: 'below' | 'over';
}

/** Keep the popup in the chat's theme while letting it escape scroll clipping. */
export function Popup({
  anchor,
  dismiss,
  placement = 'below',
  ...props
}: PopupProps) {
  const panel = React.useRef<HTMLDivElement>(null);
  const close = React.useRef(dismiss);

  React.useLayoutEffect(() => {
    close.current = dismiss;
  });

  React.useLayoutEffect(() => {
    const node = panel.current!;
    const doc = node.ownerDocument;
    const win = doc.defaultView!;

    if (node.showPopover) {
      node.popover = 'manual';
      node.showPopover();
    }

    function position() {
      const rect = anchor.getBoundingClientRect();
      const { offsetWidth: width, offsetHeight: height } = node;
      const below = rect.bottom + 6;
      const above = rect.top - height - 6;
      const left =
        placement === 'over'
          ? rect.left + (rect.width - width) / 2
          : rect.right - width;
      const top =
        placement === 'over'
          ? rect.top + (rect.height - height) / 2
          : below + height > win.innerHeight && above >= 8
            ? above
            : below;

      node.style.left =
        Math.max(
          8,
          Math.min(left, doc.documentElement.clientWidth - width - 8),
        ) + 'px';
      node.style.top =
        Math.max(8, Math.min(top, win.innerHeight - height - 8)) + 'px';
    }

    function outside(event: Event) {
      const path = event.composedPath();

      if (!path.includes(node) && !path.includes(anchor)) close.current();
    }

    position();
    node.focus({ preventScroll: true });
    const resize =
      typeof ResizeObserver !== 'undefined' && new ResizeObserver(position);

    if (resize) resize.observe(node);

    win.addEventListener('resize', position);
    doc.addEventListener('scroll', position, true);
    doc.addEventListener('pointerdown', outside, true);
    doc.addEventListener('focusin', outside, true);

    return () => {
      if (resize) resize.disconnect();

      win.removeEventListener('resize', position);
      doc.removeEventListener('scroll', position, true);
      doc.removeEventListener('pointerdown', outside, true);
      doc.removeEventListener('focusin', outside, true);
      node.hidePopover?.();
    };
  }, [anchor, placement]);

  return (
    <div
      {...props}
      ref={panel}
      tabIndex={-1}
      role="dialog"
      onKeyDown={(event) => {
        props.onKeyDown?.(event);

        if (
          event.key !== 'Escape' ||
          event.nativeEvent.isComposing ||
          event.defaultPrevented
        )
          return;

        event.preventDefault();
        event.stopPropagation();
        dismiss();
        anchor.focus({ preventScroll: true });
      }}
      style={{
        ...props.style,
        position: 'fixed',
        inset: 'auto',
        margin: 0,
        zIndex: 1000,
      }}
    />
  );
}
