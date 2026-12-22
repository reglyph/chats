import type { Page } from 'playwright';
export function installWidgetRoutes(
  page: Page,
  initial?: readonly unknown[],
): Promise<void>;
