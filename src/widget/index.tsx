import { fail, fromTag } from './config/index.js';
import { createRegistry, marker } from './core/registry.js';
declare const __REGLYPH_WIDGET_VERSION__: string;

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
