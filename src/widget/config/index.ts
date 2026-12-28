import type { WidgetOptions, SupportAdapter } from '../types/common.js';
import { appearance } from './appearance.js';
import { fail, dictionary } from './validation.js';

export { fail } from './validation.js';

export { appearance, sameAppearance } from './appearance.js';

export { fromTag } from './fromTag.js';

function apiUrl(value: unknown) {
  if (typeof value !== 'string' || !value.trim() || /[\\<>{}?#\s]/.test(value))
    fail('INVALID_API');

  let url;

  try {
    url = new URL(value, location.href);
  } catch {
    fail('INVALID_API');
  }

  if (
    url.username ||
    url.password ||
    (url.protocol !== 'https:' &&
      !(
        url.protocol === 'http:' &&
        ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
      ))
  )
    fail('INVALID_API');

  return url.href.replace(/\/$/, '');
}

function validateAdapter(adapter: SupportAdapter) {
  if (!dictionary(adapter) || typeof adapter.idempotentSend !== 'boolean')
    fail('INVALID_ADAPTER');

  for (const key of ['openSession', 'history', 'changes', 'send'] as const) {
    if (typeof adapter[key] !== 'function') fail('INVALID_ADAPTER');
  }

  for (const key of ['read', 'upload', 'download', 'dispose'] as const) {
    if (adapter[key] !== undefined && typeof adapter[key] !== 'function')
      fail('INVALID_ADAPTER');
  }

  return adapter;
}

export function configuration(options: WidgetOptions) {
  if (!dictionary(options)) fail('INVALID_OPTIONS');

  const { widgetId, api, adapter, ...rest } = options;

  if (
    typeof widgetId !== 'string' ||
    !/^[a-zA-Z0-9_-]{1,64}$/.test(widgetId.trim())
  )
    fail('INVALID_WIDGET_ID');
  if ((api === undefined) === (adapter === undefined)) fail('INVALID_SOURCE');

  return {
    widgetId: widgetId.trim(),
    source: adapter === undefined ? apiUrl(api) : validateAdapter(adapter),
    appearance: appearance(rest),
  };
}
