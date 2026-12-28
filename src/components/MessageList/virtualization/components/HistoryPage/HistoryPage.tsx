import * as React from 'react';
import type { createPageObserver } from '../../lib/pageObserver.js';
import { messageList } from '../../../message-list/message-list.js';

const useLayout =
  typeof document === 'undefined' ? React.useEffect : React.useLayoutEffect;

interface PageProps {
  observe: ReturnType<typeof createPageObserver>;
  count: number;
  pinned: boolean;
  onResize: () => void;
  children: () => React.ReactNode;
}

// Keep page slots in flow. Store the real height on exit, including wrapped
// text and media, and only estimate a page that has never been displayed.
export function HistoryPage({
  observe,
  count,
  pinned,
  onResize,
  children,
}: PageProps) {
  const page = React.useRef<HTMLDivElement>(null);
  const [height, setHeight] = React.useState<number | null | undefined>();
  const [focused, setFocused] = React.useState(false);
  const mounted = pinned || focused || height === null;
  const previous = React.useRef(mounted);

  useLayout(() => {
    if (previous.current === mounted) return;

    previous.current = mounted;
    onResize();
  }, [mounted, onResize]);

  React.useEffect(
    () =>
      observe(page.current!, (entry) => {
        if (!entry || entry.isIntersecting) setHeight(null);
        else if (entry.boundingClientRect.height > 0)
          setHeight((current) =>
            current === null ? entry.boundingClientRect.height : current,
          );
      }),
    [observe],
  );

  return (
    <div
      ref={page}
      className={messageList('page')}
      style={mounted ? undefined : { height: height ?? count * 54 }}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null))
          setFocused(false);
      }}
    >
      {mounted && children()}
    </div>
  );
}
