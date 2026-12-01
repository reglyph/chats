import { useLayoutEffect, useRef } from 'react';
import { Image } from '../index';
import icon from './chat.svg?inline';

interface WidgetProbeProps {
  open: boolean;
  onOpenChange(open: boolean): void;
}

export function WidgetProbe({ open, onOpenChange }: WidgetProbeProps) {
  const launcher = useRef<HTMLButtonElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);

  useLayoutEffect(() => {
    if (open) close.current?.focus();
    else if (wasOpen.current) launcher.current?.focus();
    wasOpen.current = open;
  }, [open]);

  return (
    <div
      className="rg-widget-probe"
      lang="en"
      onKeyDown={(event) => {
        if (open && event.key === 'Escape' && !event.nativeEvent.isComposing) {
          event.preventDefault();
          event.stopPropagation();
          onOpenChange(false);
        }
      }}
    >
      <button
        type="button"
        ref={launcher}
        part="launcher"
        aria-controls="rg-panel"
        aria-expanded={open}
        onClick={() => onOpenChange(!open)}
      >
        Support
      </button>
      <section id="rg-panel" part="panel" aria-label="Support" hidden={!open}>
        <Image src={icon} width={32} height={32} alt="" variant="circle" />
        <span>Widget preview</span>
        <button
          type="button"
          ref={close}
          part="close"
          onClick={() => onOpenChange(false)}
        >
          Close
        </button>
      </section>
    </div>
  );
}
