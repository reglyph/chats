import * as React from 'react';

const useLayout =
  typeof document === 'undefined' ? React.useEffect : React.useLayoutEffect;

// Some mobile browsers shrink only the visual viewport for the keyboard.
export function useWidgetViewport(
  root: React.RefObject<HTMLDivElement | null>,
  active: boolean,
) {
  useLayout(() => {
    const node = root.current;
    const view = node?.ownerDocument.defaultView;
    const viewport = view?.visualViewport;

    if (!active || !node || !view || !viewport) return;

    const resize = () => {
      const bottom = Math.max(
        0,
        view.innerHeight - viewport.offsetTop - viewport.height,
      );

      node.style.setProperty(
        '--rg-widget-viewport-height',
        `${viewport.height}px`,
      );
      node.style.setProperty('--rg-widget-viewport-bottom', `${bottom}px`);
    };

    resize();
    viewport.addEventListener('resize', resize);
    viewport.addEventListener('scroll', resize);

    return () => {
      viewport.removeEventListener('resize', resize);
      viewport.removeEventListener('scroll', resize);
      node.style.removeProperty('--rg-widget-viewport-height');
      node.style.removeProperty('--rg-widget-viewport-bottom');
    };
  }, [root, active]);
}
