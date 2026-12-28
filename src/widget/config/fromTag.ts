import type { WidgetLabels, WidgetOptions } from '../types/common.js';
import { fail } from './validation.js';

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
