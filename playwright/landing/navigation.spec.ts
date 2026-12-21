import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

test.beforeEach(async ({ context }) => {
  await context.route('https://www.googletagmanager.com/**', (route) =>
    route.abort(),
  );
});

test('the site and playground share navigation, including lazy chunks and custom CSS', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/');
  const link = page.getByRole('link', { name: /Open playground/ });
  await expect(link).toHaveAttribute('href', '/playground');
  await expect(
    page.getByRole('link', { name: 'HELLO@REGLYPH.TECH' }),
  ).toHaveAttribute('href', 'mailto:hello@reglyph.tech');
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
  await link.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/playground$/);
  await expect(page.getByRole('textbox', { name: 'JSX editor' })).toBeVisible();
  await page.getByRole('button', { name: 'View source' }).click();
  await expect(
    page.getByRole('dialog').locator('.token-keyword').first(),
  ).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('link', { name: 'Custom CSS example' }).click();
  await expect(page).toHaveURL(/\/playground\/unstyled\.html$/);
  await page.getByRole('link', { name: /Playground/ }).click();
  await expect(page.getByRole('heading', { name: 'Playground' })).toBeVisible();
  await page.getByRole('link', { name: 'Reglyph', exact: true }).click();
  await expect(page).toHaveURL('/');
  await expect(link).toBeVisible();
});

test('the landing serves the current Chats sample and its controls', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1360, height: 940 });
  await page.goto('/playground?view=chats');
  const demo = page.getByRole('region', { name: 'Chats', exact: true });
  const preview = demo.getByRole('region', { name: 'Chats preview' });
  await expect(demo.getByRole('textbox', { name: 'JSX editor' })).toContainText(
    'ChatSidebar',
  );
  await preview.getByRole('button', { name: /Julia S\./ }).click();
  await demo.getByRole('button', { name: 'chats.json' }).click();
  await expect(
    demo.getByRole('textbox', { name: 'JSON editor' }),
  ).toContainText('"julia"');
  await expect(
    preview.getByRole('log').locator('[data-message-id]'),
  ).toHaveCount(7);
  await demo.getByRole('button', { name: 'Dark', exact: true }).click();
  await expect(preview.locator('.messenger')).toHaveAttribute(
    'data-rg-theme',
    'dark',
  );
  for (const field of [
    preview.getByRole('searchbox'),
    preview.getByRole('textbox'),
  ]) {
    await field.click();
    await expect(field).toBeFocused();
    await expect(field).toHaveCSS('outline-style', 'none');
    await expect(field).toHaveCSS('box-shadow', 'none');
  }
  if (info.project.name === 'chromium') {
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: info.outputPath('landing-chats.png') });
  }

  // The landing serves a static copy that can lag behind the playground source.
  const sample = readFileSync(
    new URL('../../examples/playground/chats.json', import.meta.url),
    'utf8',
  );
  await page.getByRole('button', { name: 'View source' }).click();
  const source = page.getByRole('dialog', { name: 'Source code' });
  await source.getByLabel('File').selectOption('chats.json');
  await expect(source.locator('pre')).toHaveText(sample);
});

test('the nested performance demo loads its own assets and a bounded history', async ({
  page,
}) => {
  await page.goto('/playground?view=performance');
  const demo = page.getByRole('region', { name: 'Performance', exact: true });
  const rows = demo.locator('[data-message-id]');
  await expect(demo.getByRole('progressbar')).toHaveAttribute('max', '3000');
  await expect(demo.getByText(/^#3000 ·/)).toBeInViewport();
  expect(await rows.count()).toBeLessThan(200);
  await demo.getByRole('button', { name: '100', exact: true }).click();
  await expect(demo.getByRole('progressbar')).toHaveAttribute('max', '100');
  await expect(demo.getByText(/^#100 ·/)).toBeInViewport();
});

test('a deep link opens both HTTP clients under the same base path', async ({
  page,
  context,
  browserName,
}) => {
  const room = 'site-' + browserName + '-' + Date.now();
  await page.goto('/playground?view=http&identity=visitor&room=' + room);
  await page.reload();
  const field = page.getByRole('textbox', { name: 'Message', exact: true });
  await expect(field).toBeEnabled();
  const [peer] = await Promise.all([
    context.waitForEvent('page'),
    page.getByRole('link', { name: 'Open as agent' }).click(),
  ]);
  await expect(peer).toHaveURL(/\/playground\?view=http/);
  await expect(peer.getByLabel('API format')).toHaveValue('alternate');
  await field.fill('Test the connected playground');
  await field.press('Enter');
  const message = peer
    .getByRole('log')
    .locator('[data-message-id]')
    .filter({ hasText: 'Test the connected playground' });
  await message.getByRole('button', { name: 'Reply' }).click();
  await peer.locator('.exchange input[type=file]').setInputFiles({
    name: 'pickup.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('Station'),
  });
  await peer.getByRole('button', { name: 'Send', exact: true }).click();
  await page.bringToFront();
  await expect(
    page.getByRole('link', { name: 'Open pickup.txt' }),
  ).toHaveAttribute('href', /^blob:/);
  await expect(
    page.getByRole('button', { name: 'Go to original message' }),
  ).toBeVisible();
});

test('a site outside the designated demo origin never probes the local API', async ({
  page,
}) => {
  // A second hostname serves the same static build without demo permissions.
  const calls: string[] = [];
  page.on('request', (request) => {
    if (new URL(request.url()).port === '4193') calls.push(request.url());
  });
  await page.goto('http://localhost:5188/playground?view=http');
  await expect(
    page.getByRole('region', { name: 'Support', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'HTTP', exact: true }),
  ).toHaveCount(0);
  await expect(page.getByRole('textbox', { name: 'JSX editor' })).toBeVisible();
  expect(calls).toEqual([]);
});
