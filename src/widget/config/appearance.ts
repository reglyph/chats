import { widgetLabels } from '../constants/labels.js';
import type { WidgetAppearance, WidgetLabels } from '../types/common.js';
import { fail, dictionary } from './validation.js';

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
