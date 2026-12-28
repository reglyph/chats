import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { expect, test } from './fixture';

const guide = readFileSync(
  'website/src/content/docs/html-widget/events.md',
  'utf8',
);
const example = guide.match(
  /```html title="On-demand support"\r?\n([\s\S]*?)\r?\n```/,
);

if (!example) throw new Error('Missing on-demand support example');

const markup = example[1];

test('the documented support button defers download, retries and reuses the panel', async ({
  page,
}) => {
  const requests: string[] = [];

  page.on('request', (request) => {
    const path = new URL(request.url()).pathname;

    if (path === '/widget.js' || path.endsWith('/session')) requests.push(path);
  });
  await page.route('**/plain-html/lazy', (route) =>
    route.fulfill({
      contentType: 'text/html; charset=utf-8',
      body: '<!doctype html>' + markup,
    }),
  );
  await page.route('**/widget.js', (route) => route.abort(), { times: 1 });
  await page.goto('/plain-html/lazy');
  expect(requests).toEqual([]);
  const trigger = page.getByRole('button', { name: 'Ask about my order' });

  await trigger.click();
  await expect(page.getByRole('status')).toContainText('Try again.');
  await trigger.click();
  const field = page.getByRole('textbox');

  await field.fill('Save me');
  await field.press('Escape');
  await trigger.click();
  await expect(field).toHaveValue('Save me');
  await expect(page.getByRole('dialog')).toBeFocused();
  expect(requests).toEqual([
    '/widget.js',
    '/widget.js',
    '/api/support/session',
  ]);
});

test('the documented loader forwards the host nonce to the script and shadow styles', async ({
  page,
}) => {
  const nonce = randomBytes(16).toString('base64');

  await page.route('**/plain-html/nonce', (route) =>
    route.fulfill({
      contentType: 'text/html; charset=utf-8',
      headers: {
        'Content-Security-Policy': `script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'`,
      },
      body:
        '<!doctype html>' +
        markup.replace('<script>', `<script nonce="${nonce}">`),
    }),
  );
  await page.goto('/plain-html/nonce');
  await page.getByRole('button', { name: 'Ask about my order' }).click();
  const panel = page.getByRole('dialog');

  await expect(panel).toBeVisible();
  expect(
    await panel.evaluate((element) => {
      const shadow = element.getRootNode() as ShadowRoot;
      const style = shadow.querySelector('style');

      return style?.sheet ? style.nonce : null;
    }),
  ).toBe(nonce);
});
