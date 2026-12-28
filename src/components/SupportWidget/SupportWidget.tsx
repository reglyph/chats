import * as React from 'react';
import { ChatAppearance } from '../../shared/appearance/index.js';
import { supportWidget } from './support-widget/support-widget.js';
import type {
  LauncherRenderProps,
  SupportWidgetProps,
} from './types/common.js';

import { defaults } from './constants/labels.js';
import { Launcher } from './components/Launcher/Launcher.js';
import { useWidgetViewport } from './hooks/useWidgetViewport.js';

const useLayout =
  typeof document === 'undefined' ? React.useEffect : React.useLayoutEffect;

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
      const node = panel.current;

      if (!node) return;

      const active =
        (node.getRootNode() as Document | ShadowRoot).activeElement ??
        node.ownerDocument.activeElement;

      if (open) {
        // A child such as ChatInput can already have claimed focus on open.
        if (!node.contains(active)) node.focus({ preventScroll: true });
      } else if (wasOpen.current) {
        // A host can minimize the widget after focus has moved to its own form.
        if (active === node.ownerDocument.body || node.contains(active)) {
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
