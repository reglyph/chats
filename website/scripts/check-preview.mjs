import assert from 'node:assert/strict';
import { readdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { preview } from 'vite';

const server = await preview({
  configFile: false,
  preview: { host: '127.0.0.1', port: 0 },
});
let browser;
try {
  browser = await chromium.launch();
  const page = await browser.newPage({
    baseURL: server.resolvedUrls.local[0],
    timezoneId: 'Asia/Tokyo',
    locale: 'en-GB',
  });
  const errors = [];
  page.on('pageerror', (error) => errors.push([page.url(), error.message]));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push([page.url(), message.text()]);
  });

  const components = await readdir('dist/components');
  const routes = components.map((name) => '/components/' + name + '/');
  routes.push('/guides/attachments/');
  let count = 0;
  for (const route of routes) {
    await page.goto(route);
    await page.locator('.rg-example').scrollIntoViewIfNeeded();
    const controls = page.locator(
      'astro-island:not([ssr]) .rg-example-controls',
    );
    await controls.waitFor();
    if (route === '/guides/attachments/') {
      // The UTC evening in the static page falls on the next day in Tokyo.
      await page.locator('.rg-example time', { hasText: '05:30' }).waitFor();
    }
    const variants = controls.getByRole('group').getByRole('button');
    for (const button of await variants.all()) {
      await button.click();
      assert.equal(await button.getAttribute('aria-pressed'), 'true', route);
      count++;
    }
    await controls.getByRole('button', { name: 'Reset example' }).click();
  }

  await page.goto('/demos/widget/');
  await page.getByRole('button', { name: 'Open support' }).click();
  const field = page.getByRole('textbox', { name: 'Message' });
  await field.fill('A local question');
  await field.press('Enter');
  await page.getByRole('log').getByText('A local question').waitFor();
  await field.press('Escape');
  await page.getByRole('button', { name: 'Open support' }).waitFor();

  await page.goto('/demos/playground/');
  await page.getByRole('button', { name: 'HTTP', exact: true }).click();
  const setup = page.getByRole('region', { name: 'HTTP setup' });
  await setup.waitFor();
  for (const query of ['identity=agent', 'identity=visitor&widget=1']) {
    await page.goto('/demos/playground/?view=http&' + query);
    await setup.waitFor();
  }
  await page.goto('/demos/playground/?view=performance');
  const demo = page.getByRole('region', { name: 'Performance', exact: true });
  await demo.getByText(/^#3000 ·/).waitFor();
  assert((await demo.locator('[data-message-id]').count()) < 200);
  assert.deepEqual(errors, []);
  console.log(`Checked ${count} example variants, HTTP setup and Performance.`);
} finally {
  await browser?.close();
  await server.close();
}
