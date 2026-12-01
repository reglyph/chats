/// <reference types="vite/client" />
import { createRoot } from 'react-dom/client';
import componentStyles from '../../styles/styles.scss?inline';
import { WidgetProbe } from './WidgetProbe';
import probeStyles from './probe.scss?inline';

declare const __REGLYPH_WIDGET_VERSION__: string;

interface ProbeHandle {
  open(): void;
  close(): void;
  destroy(): void;
}

// Each classic script has its own scope. Reuse the first script's registry
// and renderer without exposing a public mounting API for the prototype.
const register = Symbol.for('@reglyph/chats/widget-probe');

function createRegistry() {
  const instances = new Map<string, ProbeHandle>();
  const stack = document.createElement('div');
  Object.assign(stack.style, {
    all: 'initial',
    position: 'fixed',
    insetInlineEnd: '12px',
    insetBlockEnd: '12px',
    display: 'grid',
    justifyItems: 'end',
    gap: '12px',
    zIndex: '1000',
  });

  return {
    version: __REGLYPH_WIDGET_VERSION__,
    get: (id: string) => instances.get(id),
    [register](id: string, nonce: string) {
      if (instances.has(id)) return;

      const host = document.createElement('div');
      host.dataset.rgWidget = id;
      // The host itself still participates in the page cascade.
      host.style.all = 'initial';
      const shadow = host.attachShadow({ mode: 'open' });
      const style = document.createElement('style');
      if (nonce) style.nonce = nonce;
      style.textContent = componentStyles + probeStyles;
      const container = document.createElement('div');
      shadow.append(style, container);
      stack.append(host);
      if (!stack.isConnected) document.body.append(stack);

      const root = createRoot(container);
      let destroyed = false;
      function render(open: boolean) {
        if (!destroyed) {
          root.render(<WidgetProbe open={open} onOpenChange={render} />);
        }
      }

      instances.set(id, {
        open: () => render(true),
        close: () => render(false),
        destroy() {
          if (destroyed) return;
          destroyed = true;
          root.unmount();
          host.remove();
          instances.delete(id);
          if (instances.size === 0) stack.remove();
        },
      });
      render(false);
    },
  };
}

function initialize(script: HTMLScriptElement) {
  const id = script.dataset.widgetId?.trim();
  if (!id) {
    console.error('[ReglyphChats] Missing data-widget-id');
    return;
  }

  const page = window as Window & {
    ReglyphChats?: ReturnType<typeof createRegistry>;
  };
  const existing = page.ReglyphChats;
  if (
    existing !== undefined &&
    (existing?.version !== __REGLYPH_WIDGET_VERSION__ ||
      typeof existing[register] !== 'function')
  ) {
    console.error('[ReglyphChats] Incompatible global');
    return;
  }

  const registry = (page.ReglyphChats ??= createRegistry());
  const nonce = script.nonce ?? '';
  const mount = () => registry[register](id, nonce);
  if (document.body) mount();
  else document.addEventListener('DOMContentLoaded', mount, { once: true });
}

if (document.currentScript instanceof HTMLScriptElement) {
  initialize(document.currentScript);
}
