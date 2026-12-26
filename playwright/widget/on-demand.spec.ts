import { readFileSync } from 'node:fs';
import { expect, test } from './fixture';

test('the documented support button defers download, retries and reuses the panel', async ({
  page,
}) => {
  const guide = readFileSync(
    'website/src/content/docs/html-widget/events.md',
    'utf8',
  );
  const example = guide.match(
    /```html title="On-demand support"\r?\n([\s\S]*?)\r?\n```/,
  );
  if (!example) throw new Error('Missing on-demand support example');
  const requests: string[] = [];
  page.on('request', (request) => {
    const path = new URL(request.url()).pathname;
    if (path === '/widget.js' || path.endsWith('/session')) requests.push(path);
  });
  await page.route('**/plain-html/lazy', (route) =>
    route.fulfill({
      contentType: 'text/html; charset=utf-8',
      body: '<!doctype html>' + example[1],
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
