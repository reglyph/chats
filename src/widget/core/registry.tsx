/// <reference types="vite/client" />
import { createRoot } from 'react-dom/client';
import { ChatClient } from '../../client/index.js';
import { createSupportAdapter } from '../../adapters/http/index.js';
import {
  appearance,
  configuration,
  fail,
  sameAppearance,
} from '../config/index.js';
import { checkedAdapter } from '../../adapters/custom/checkedAdapter.js';
import { Widget } from '../components/Widget/Widget.js';
import { createHost } from './shadowRoot.js';
import type { ReglyphChats, WidgetHandle } from '../types/common.js';

declare const __REGLYPH_WIDGET_VERSION__: string;

export const marker = Symbol.for('@reglyph/chats/widget');
type Config = ReturnType<typeof configuration>;

export function createRegistry(nonce: string): ReglyphChats {
  const instances = new Map<string, { config: Config; handle: WidgetHandle }>();
  const stack = document.createElement('div');

  Object.assign(stack.style, {
    all: 'initial',
    position: 'fixed',
    insetInlineEnd: '0',
    insetBlockEnd: '0',
    display: 'flex',
    flexDirection: 'row-reverse',
    alignItems: 'flex-end',
    maxInlineSize: '100%',
    pointerEvents: 'none',
    zIndex: 'var(--rg-widget-z-index, 1000)',
  });

  const registry: ReglyphChats = {
    version: __REGLYPH_WIDGET_VERSION__,
    get: (id) => instances.get(id)?.handle,
    mount(options) {
      const config = configuration(options);
      const { widgetId, source } = config;
      const existing = instances.get(widgetId);

      if (existing) {
        if (
          existing.config.source !== source ||
          !sameAppearance(existing.config.appearance, config.appearance)
        )
          fail('INSTANCE_CONFLICT');

        return existing.handle;
      }

      const adapter =
        typeof source === 'string'
          ? createSupportAdapter(source)
          : checkedAdapter(source);
      const client = new ChatClient(adapter, widgetId);
      const { host, container } = createHost(widgetId, nonce);
      const root = createRoot(container);
      let view = config.appearance;
      let started = false;
      let open = false;
      let destroyed = false;

      function render() {
        if (destroyed || !host.isConnected) return;

        host.dataset.rgTheme = view.theme;
        root.render(
          <Widget
            client={client}
            uploads={!!adapter.upload}
            open={open}
            onOpenChange={toggle}
            view={view}
          />,
        );
      }

      function attach() {
        stack.append(host);

        if (!stack.isConnected) document.body.append(stack);

        render();
      }

      function toggle(next: boolean) {
        if (destroyed || open === next) return;

        open = next;

        if (open && !started) {
          started = true;
          void client.connect();
        }

        render();
      }

      const handle: WidgetHandle = {
        open() {
          if (destroyed) return;
          if (!open) return toggle(true);

          const panel = container.querySelector<HTMLElement>('[part="panel"]');

          if (panel && !panel.matches(':focus-within'))
            panel.focus({ preventScroll: true });
        },
        close: () => toggle(false),
        update(options) {
          if (destroyed) return;

          view = appearance(options, view);
          render();
        },
        destroy() {
          if (destroyed) return;

          destroyed = true;
          document.removeEventListener('DOMContentLoaded', attach);
          instances.delete(widgetId);
          root.unmount();
          host.remove();

          if (!instances.size) stack.remove();

          client.dispose();
        },
      };

      instances.set(widgetId, { config, handle });

      if (document.body) attach();
      else
        document.addEventListener('DOMContentLoaded', attach, { once: true });

      return handle;
    },
  };

  return Object.defineProperty(registry, marker, { value: true });
}
