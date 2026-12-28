import { test as base, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { installWidgetRoutes } from '../../scripts/package/widget-routes.mjs';

const script = process.env.REGLYPH_ARCHIVE
  ? execFileSync('tar', [
      '-xOf',
      process.env.REGLYPH_ARCHIVE,
      'package/dist/widget.js',
    ])
  : readFileSync('dist/widget.js');

export const test = base.extend({
  page: async ({ page }, run) => {
    const initial = Array.from({ length: 30 }, (_, i) => ({
      id: String(i + 1),
      senderId: 'agent',
      seq: i + 1,
      version: 1,
      body: 'Message ' + i,
      delivery: 'seen',
      createdAt: '2026-01-02T03:04:00.000Z',
    }));

    await installWidgetRoutes(page, initial);
    await page.route('**/widget.js', (route) =>
      route.fulfill({
        body: script,
        contentType: 'text/javascript; charset=utf-8',
      }),
    );
    await page.route('**/plain-html/**', (route) =>
      route.fulfill({
        contentType: 'text/html; charset=utf-8',
        body: '<!doctype html><meta charset="utf-8"><script src="/widget.js" defer data-widget-id="store" data-api="/support"></script>',
      }),
    );
    await run(page);
  },
});
export { expect };
