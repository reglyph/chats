import { widgetLabels } from './labels.js';
import type {
  WidgetAppearance,
  WidgetLabels,
  WidgetOptions,
  SupportAdapter,
} from './types.js';

export function fail(code: string): never {
  throw new Error('[ReglyphChats] ' + code);
}

function dictionary(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

export function appearance(
  options: WidgetAppearance,
  current?: Required<WidgetAppearance>,
): Required<WidgetAppearance> {
  if (
    !dictionary(options) ||
    Object.keys(options).some(
      (key) => !['theme', 'locale', 'labels'].includes(key),
    )
  )
    fail('INVALID_APPEARANCE');
  const {
    theme = current?.theme ?? 'light',
    locale = current?.locale ?? 'en-GB',
    labels = {},
  } = options;
  if (theme !== 'light' && theme !== 'dark') fail('INVALID_THEME');
  if (typeof locale !== 'string' || !locale) fail('INVALID_LOCALE');
  let language;
  try {
    language = Intl.getCanonicalLocales(locale)[0];
  } catch {
    fail('INVALID_LOCALE');
  }
  if (!dictionary(labels)) fail('INVALID_LABELS');
  for (const [key, value] of Object.entries(labels)) {
    if (
      !Object.prototype.hasOwnProperty.call(widgetLabels, key) ||
      typeof value !== 'string' ||
      !value.trim() ||
      /[<>]|^\s*function\s*\(/.test(value)
    )
      fail('INVALID_LABELS');
  }
  return { theme, locale: language, labels: { ...current?.labels, ...labels } };
}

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

export function fromTag(data: DOMStringMap): WidgetOptions {
  const { widgetId = '', api = '', locale, theme, labels } = data;
  let overrides: Partial<WidgetLabels> | undefined;
  if (labels !== undefined) {
    try {
      overrides = JSON.parse(labels);
    } catch {
      fail('INVALID_LABELS');
    }
  }
  if (theme !== undefined && theme !== 'light' && theme !== 'dark')
    fail('INVALID_THEME');
  return { widgetId, api, locale, theme, labels: overrides };
}

export function sameAppearance(
  a: Required<WidgetAppearance>,
  b: Required<WidgetAppearance>,
) {
  return (
    a.theme === b.theme &&
    a.locale === b.locale &&
    Object.keys(a.labels).length === Object.keys(b.labels).length &&
    Object.entries(a.labels).every(
      ([key, text]) => b.labels[key as keyof WidgetLabels] === text,
    )
  );
}
