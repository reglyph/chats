import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const script = readFileSync('dist/widget.js');
const example = readFileSync('examples/plain-html/index.html', 'utf8');
const origin = 'https://store.example';
const nonce = 'cmVnbHlwaC10ZXN0';
const tag = (id: string) =>
  `<script defer nonce="${nonce}" src="/dist/widget.js" data-widget-id="${id}"></script>`;

declare const window: Window & {
  ReglyphChats: {
    get(id: string):
      | {
          open(): void;
          close(): void;
          destroy(): void;
        }
      | undefined;
  };
};

test('one classic script runs on the example page without extra requests', async ({
  page,
}) => {
  const unexpected: string[] = [];
  page.on('pageerror', (error) => unexpected.push(error.message));
  await page.route('**/*', (route) => {
    const url = route.request().url();
    if (url === origin + '/examples/plain-html/') {
      return route.fulfill({ contentType: 'text/html', body: example });
    }
    if (url === origin + '/dist/widget.js') {
      return route.fulfill({ contentType: 'text/javascript', body: script });
    }
    unexpected.push(url);
    return route.abort();
  });
  await page.goto(origin + '/examples/plain-html/');
  const button = page.getByRole('button', { name: 'Support' });
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await button.click();
  await expect(page.getByRole('button', { name: 'Close' })).toBeFocused();
  const image = page.locator('[part="panel"] img');
  await expect(image).toHaveJSProperty('complete', true);
  await expect(image).not.toHaveJSProperty('naturalWidth', 0);
  await expect(image).toHaveCSS('border-radius', '100%');
  await page.keyboard.press('Escape');
  await expect(button).toBeFocused();
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  expect(
    await page.evaluate(() => 'React' in window || 'ReactDOM' in window),
  ).toBe(false);
  expect(unexpected).toEqual([]);
});

test('nonce, duplicate tags and lifecycle are scoped to each instance', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.route('**/*', (route) => {
    if (route.request().url() === origin + '/dist/widget.js') {
      return route.fulfill({ contentType: 'text/javascript', body: script });
    }
    return route.fulfill({
      contentType: 'text/html',
      headers: {
        'Content-Security-Policy': `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; img-src data:`,
      },
      body: `<!doctype html>
        <link rel="icon" href="data:,">
        <style nonce="${nonce}">
          button { color: red !important; background: black !important }
          [data-rg-widget="first"] { --rg-accent: #345678 }
        </style>
        ${tag('first')}${tag('second')}${tag('first')}
        <button id="outside">Outside</button>`,
    });
  });
  await page.goto(origin);
  const first = page.locator('[data-rg-widget="first"]');
  const second = page.locator('[data-rg-widget="second"]');
  await expect(first).toHaveCount(1);
  await expect(page.locator('#outside')).toHaveCSS(
    'background-color',
    'rgb(0, 0, 0)',
  );
  await expect(first.locator('[part="launcher"]')).toHaveCSS(
    'background-color',
    'rgb(52, 86, 120)',
  );
  await expect(second.locator('[part="launcher"]')).toHaveCSS(
    'background-color',
    'rgb(55, 85, 207)',
  );
  await page.evaluate(() => window.ReglyphChats.get('first')!.open());
  await expect(first.locator('[part="panel"]')).toBeVisible();
  await second.locator('[part="launcher"]').click();
  await expect(second.locator('[part="close"]')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(second.locator('[part="panel"]')).toBeHidden();
  await expect(first.locator('[part="panel"]')).toBeVisible();
  await page.evaluate(() => window.ReglyphChats.get('first')!.close());
  await expect(first.locator('[part="panel"]')).toBeHidden();
  await page.evaluate(() => {
    const handle = window.ReglyphChats.get('first')!;
    handle.destroy();
    handle.destroy();
    handle.open();
  });
  await expect(first).toHaveCount(0);
  expect(
    await page.evaluate(() => window.ReglyphChats.get('first')),
  ).toBeUndefined();
  await page.evaluate(() => window.ReglyphChats.get('second')!.destroy());
  await expect(page.locator('[data-rg-widget]')).toHaveCount(0);
  await page.evaluate((nonce) => {
    const script = document.createElement('script');
    script.nonce = nonce;
    script.src = '/dist/widget.js';
    script.dataset.widgetId = 'first';
    document.head.append(script);
  }, nonce);
  await expect(first.locator('[part="launcher"]')).toHaveAttribute(
    'aria-expanded',
    'false',
  );
  await page.evaluate(() => window.ReglyphChats.get('first')!.destroy());
  expect(errors).toEqual([]);
});
