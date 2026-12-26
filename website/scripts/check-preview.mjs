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

  await checkNavigation(page);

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
    const example = page.locator('.rg-example');
    if (route === '/guides/attachments/') {
      // The UTC evening in the static page falls on the next day in Tokyo.
      await example.locator('time', { hasText: '05:30' }).waitFor();
      await example.locator('input[type="file"]').setInputFiles({
        name: 'itinerary.txt',
        mimeType: 'text/plain',
        buffer: Buffer.from('Train at 09:00'),
      });
      const field = example.getByRole('textbox');
      await field.fill('Tickets');
      await field.press('Enter');
      const log = example.getByRole('log');
      await log.getByText('itinerary.txt', { exact: true }).waitFor();
      await log.getByText('Tickets', { exact: true }).waitFor();
      assert.equal(await field.inputValue(), '');
    } else if (route === '/components/chat-input/') {
      const field = example.getByRole('textbox');
      await controls.getByRole('button', { name: 'offline' }).click();
      await field.fill('Please retry');
      await field.press('Enter');
      await example.getByText('Could not send.', { exact: false }).waitFor();
      await controls.getByRole('button', { name: 'online' }).click();
      assert.equal(await field.inputValue(), 'Please retry');
      await field.press('Enter');
      await example.getByText('Please retry', { exact: true }).waitFor();
      assert.equal(await field.inputValue(), '');
    } else if (route === '/components/message-list/') {
      const older = example.getByRole('button', {
        name: 'Load older messages',
      });
      await older.press('Enter');
      const log = example.getByRole('log');
      await log.getByText('Welcome back!', { exact: true }).waitFor();
      assert(await log.evaluate((node) => node === document.activeElement));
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
  console.log(
    `Checked ${count} variants, drafts, files, history, HTTP setup and Performance.`,
  );
} finally {
  await browser?.close();
  await server.close();
}

async function checkNavigation(page) {
  const heading = (name) =>
    page.getByRole('heading', { level: 1, name, exact: true }).waitFor();
  const menu = page.getByRole('navigation', { name: 'Main', exact: true });
  const link = (name) => menu.getByRole('link', { name, exact: true });
  const sidebar = page.locator('#starlight__sidebar');
  const scroll = () => sidebar.evaluate((el) => el.scrollTop);

  await page.goto('/');
  const preview = page.getByRole('region', { name: 'Local chat preview' });
  const composer = preview.getByRole('textbox');
  const log = preview.getByRole('log');
  await page.locator('astro-island:not([ssr]) .live-chat').waitFor();
  await preview
    .getByRole('button', { name: 'Reply', exact: true })
    .last()
    .click();
  await composer.fill('See you there');
  await composer.press('Enter');
  const sent = log.locator('[data-message-id]').last();
  await sent.getByText('See you there', { exact: true }).waitFor();
  await sent
    .getByText('Meet me at the main entrance at seven?', { exact: true })
    .waitFor();
  assert.equal(await composer.inputValue(), '');
  const header = await page.locator('header.header').elementHandle();
  const theme = page.getByRole('combobox', { name: 'Select theme' });
  await theme.selectOption('light');
  await page.getByRole('link', { name: 'Get started' }).click();
  await heading('Installation');
  await menu.getByText('Guides', { exact: true }).click();
  await link('ChatInput').evaluate((el) =>
    el.scrollIntoView({ block: 'center' }),
  );
  const top = await scroll();
  assert(top > 0);
  const pane = await sidebar.elementHandle();
  for (const name of ['ChatInput', 'ChatSidebar']) {
    await link(name).click();
    await heading(name);
    assert.equal(await link(name).getAttribute('aria-current'), 'page');
    assert.equal(await scroll(), top, 'Sidebar moved on navigation');
    assert.equal(await link('In-app chat').isVisible(), false);
    assert.equal(
      await page.locator('html').getAttribute('data-theme'),
      'light',
    );
  }
  await page.goBack();
  await heading('ChatInput');
  assert.equal(await scroll(), top);
  assert(await header.evaluate((el) => el.isConnected));
  assert(await pane.evaluate((el) => el.isConnected));
  const reply = page
    .getByRole('group', { name: 'Example variants' })
    .getByRole('button', { name: 'reply', exact: true });
  await page.locator('astro-island:not([ssr]) .rg-example-controls').waitFor();
  await reply.click();
  assert.equal(await reply.getAttribute('aria-pressed'), 'true');
  await page
    .getByRole('navigation', { name: 'Page navigation' })
    .getByRole('link', { name: 'API Reference' })
    .click();
  await page.waitForURL('**/chat-input/#api-reference');
  const articleTop = await page.evaluate(() => window.scrollY);
  assert(articleTop > 0);
  await page.keyboard.press('Control+k');
  const dialog = page.getByRole('dialog', { name: 'Search' });
  await dialog.getByRole('textbox').fill('ChatContainer');
  await dialog
    .getByRole('link', { name: 'ChatContainer', exact: true })
    .click();
  await heading('ChatContainer');
  await dialog.waitFor({ state: 'hidden' });
  assert.equal(await page.evaluate(() => window.scrollY), 0);
  await page.goBack();
  await page.waitForURL('**/chat-input/#api-reference');
  await heading('ChatInput');
  assert.equal(await page.evaluate(() => window.scrollY), articleTop);
  await page.goForward();
  await heading('ChatContainer');
  await theme.selectOption('auto');

  const desktop = page.viewportSize();
  await page.setViewportSize({ width: 390, height: 844 });
  await menu.getByRole('button', { name: 'Menu' }).click();
  await link('Introduction').click();
  await heading('Introduction');
  await sidebar.waitFor({ state: 'hidden' });
  await page.locator('.main-frame:not([inert])').waitFor();
  await page.setViewportSize(desktop);
  console.log('Checked desktop and mobile documentation navigation.');
}
