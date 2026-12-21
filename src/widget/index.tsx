/// <reference types="vite/client" />
import { createRoot } from 'react-dom/client';
import { ChatClient } from '../../integration/reference/client.js';
import { createSupportAdapter } from '../../integration/reference/http/index.js';
import {
  appearance,
  configuration,
  fail,
  fromTag,
  sameAppearance,
} from './config.js';
import { checkedAdapter } from './adapter.js';
import { Widget } from './Widget.js';
import styles from './widget.scss?inline';
import type { ReglyphChats, WidgetHandle } from './types.js';

declare const __REGLYPH_WIDGET_VERSION__: string;

const marker = Symbol.for('@reglyph/chats/widget');
type Config = ReturnType<typeof configuration>;

function createRegistry(nonce: string): ReglyphChats {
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
      const host = document.createElement('div');
      host.dataset.rgWidget = widgetId;
      Object.assign(host.style, {
        all: 'initial',
        minInlineSize: '0',
        pointerEvents: 'none',
      });
      const shadow = host.attachShadow({ mode: 'open' });
      const style = document.createElement('style');
      if (nonce) style.nonce = nonce;
      style.textContent = styles;
      const container = document.createElement('div');
      shadow.append(style, container);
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
        open: () => toggle(true),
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

function initialize(script: HTMLScriptElement) {
  const existing = window.ReglyphChats;
  if (
    existing !== undefined &&
    (existing?.version !== __REGLYPH_WIDGET_VERSION__ ||
      !Object.prototype.hasOwnProperty.call(existing, marker))
  )
    fail('INCOMPATIBLE_GLOBAL');
  const registry = (window.ReglyphChats ??= createRegistry(script.nonce ?? ''));
  if (script.dataset.auto === 'false') return;
  if (script.dataset.auto !== undefined && script.dataset.auto !== 'true')
    fail('INVALID_AUTO');
  registry.mount(fromTag(script.dataset));
}

if (document.currentScript instanceof HTMLScriptElement) {
  try {
    initialize(document.currentScript);
  } catch (error) {
    // Limit automatic startup diagnostics to known configuration codes.
    console.error(
      error instanceof Error && /^\[ReglyphChats\] [A-Z_]+$/.test(error.message)
        ? error.message
        : '[ReglyphChats] STARTUP_FAILED',
    );
  }
}
