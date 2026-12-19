import * as React from 'react';
import { ChatAppearance } from '../ChatContainer/appearance.js';
import { supportWidget } from './support-widget/support-widget.js';
import type {
  LauncherRenderProps,
  SupportWidgetLabels,
  SupportWidgetProps,
} from './types/common.js';

const defaults: SupportWidgetLabels = {
  open: 'Open support',
  minimize: 'Minimize support',
  panel: 'Support chat',
  unread: (count) =>
    count === 1 ? '1 unread message' : `${count} unread messages`,
};

const useLayout =
  typeof document === 'undefined' ? React.useEffect : React.useLayoutEffect;

// Some mobile browsers shrink only the visual viewport for the keyboard.
function useWidgetViewport(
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

function Launcher({
  buttonProps,
  open,
  unreadCount,
  renderLauncher,
}: Omit<LauncherRenderProps, 'defaultNode'> &
  Pick<SupportWidgetProps, 'renderLauncher'>) {
  const defaultNode = (
    <button {...buttonProps}>
      <svg
        aria-hidden="true"
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {open ? (
          <path d="m6 9 6 6 6-6" />
        ) : (
          <path d="M7 4h10a4 4 0 0 1 4 4v6a4 4 0 0 1-4 4h-6l-6 3v-3.54A4 4 0 0 1 3 14V8a4 4 0 0 1 4-4ZM8 9h8m-8 4h5" />
        )}
      </svg>
      {!open && unreadCount > 0 && (
        <span className={supportWidget('badge')} aria-hidden="true">
          {unreadCount > 99 ? '99+' : unreadCount}
        </span>
      )}
    </button>
  );
  return renderLauncher
    ? renderLauncher({ buttonProps, defaultNode, open, unreadCount })
    : defaultNode;
}

export const SupportWidget = React.forwardRef<
  HTMLDivElement,
  SupportWidgetProps
>(
  (
    {
      open,
      onOpenChange,
      unreadCount = 0,
      embedded = false,
      theme = 'light',
      accent,
      labels: overrides,
      renderLauncher,
      children,
      className,
      onKeyDown,
      ...rest
    },
    ref,
  ) => {
    const appearance = React.useMemo(
      () => ({ theme, accent }),
      [theme, accent],
    );
    const root = React.useRef<HTMLDivElement>(null);
    const launcher = React.useRef<HTMLButtonElement>(null);
    const panel = React.useRef<HTMLDivElement>(null);
    const panelId = React.useId();
    const wasOpen = React.useRef(false);
    React.useImperativeHandle(ref, () => root.current!, []);
    useWidgetViewport(root, open && !embedded);

    useLayout(() => {
      if (open) {
        panel.current?.focus({ preventScroll: true });
      } else if (wasOpen.current && panel.current) {
        // A host can minimize the widget after focus has moved to its own form.
        const node = panel.current;
        const active = (node.getRootNode() as Document | ShadowRoot)
          .activeElement;
        if (
          !active ||
          active === node.ownerDocument.body ||
          node.contains(active)
        ) {
          launcher.current?.focus({ preventScroll: true });
        }
      }
      wasOpen.current = open;
    }, [open]);

    const labels = { ...defaults, ...overrides };
    const count =
      Number.isSafeInteger(unreadCount) && unreadCount > 0 ? unreadCount : 0;
    const buttonProps: LauncherRenderProps['buttonProps'] = {
      'ref': launcher,
      'type': 'button',
      'part': 'launcher',
      'className': supportWidget('launcher'),
      'aria-haspopup': 'dialog',
      'aria-controls': panelId,
      'aria-expanded': open,
      'aria-label': open
        ? labels.minimize
        : count
          ? `${labels.open}, ${labels.unread(count)}`
          : labels.open,
      'onClick': (event) => {
        if (!event.defaultPrevented) onOpenChange(!open);
      },
    };

    return (
      <div
        {...rest}
        ref={root}
        className={supportWidget({ embedded }, className)}
        data-rg-theme={theme}
        data-rg-accent={accent}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (
            !open ||
            event.defaultPrevented ||
            event.key !== 'Escape' ||
            event.nativeEvent.isComposing ||
            event.nativeEvent.keyCode === 229 ||
            !event.currentTarget.contains(event.target as Node)
          )
            return;
          event.preventDefault();
          event.stopPropagation();
          onOpenChange(false);
        }}
      >
        <Launcher
          open={open}
          buttonProps={buttonProps}
          unreadCount={count}
          renderLauncher={renderLauncher}
        />
        <div
          id={panelId}
          ref={panel}
          role="dialog"
          part="panel"
          tabIndex={-1}
          aria-label={labels.panel}
          className={supportWidget('panel')}
          hidden={!open}
        >
          <ChatAppearance.Provider value={appearance}>
            {children}
          </ChatAppearance.Provider>
        </div>
      </div>
    );
  },
);

SupportWidget.displayName = 'SupportWidget';
