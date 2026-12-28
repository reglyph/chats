import assert from 'node:assert/strict';
import { readdir } from 'node:fs/promises';
import { chromium, webkit } from 'playwright';
import { preview } from 'vite';

const server = await preview({
  configFile: false,
  preview: { host: '127.0.0.1', port: 0 },
});
let browser;
try {
  const engine = process.argv.includes('--webkit') ? webkit : chromium;
  browser = await engine.launch();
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

  await checkNavigation(page, engine === chromium);
  await checkNarrowPages(page);
  await page.goto('/404.html');
  await page
    .getByRole('heading', { level: 1, name: 'Page not found' })
    .waitFor();
  await page.getByRole('link', { name: 'Build a React chat' }).click();
  await page
    .getByRole('heading', { level: 1, name: 'React quick start' })
    .waitFor();
  await page.locator('.rg-example').scrollIntoViewIfNeeded();
  await page.locator('astro-island:not([ssr]) .rg-example-controls').waitFor();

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
    if (
      route === '/components/image/' ||
      route === '/components/message-list/'
    ) {
      const asset = page.locator('.example-asset a[download]');
      const url = await asset.getAttribute('href');
      assert.equal(url, '/demos/landscape.svg');
      const response = await page.request.get(url);
      assert(response.ok() && (await response.text()).includes('<svg'));
    }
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

async function checkNarrowPages(page) {
  const desktop = page.viewportSize();
  await page.setViewportSize({ width: 320, height: 800 });
  for (const route of [
    '/components/chat-input/',
    '/customization/css-variables/',
    '/guides/api-reference/',
    '/getting-started/introduction/',
    '/html-widget/http-api/',
  ]) {
    await page.goto(route);
    await page.evaluate(() => document.fonts.ready);
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
      route,
    );
    const tables = page.locator('main table');
    assert((await tables.count()) > 0);
    assert(
      await tables.evaluateAll((elements) =>
        elements.every((table) => {
          if (table.scrollWidth > table.clientWidth + 1) return false;
          const cells = [...table.tBodies[0].rows[0].cells];
          if (table.dataset.layout === 'props') {
            return (
              cells.length === 4 &&
              table.tHead.rows[0].cells[2].textContent === 'Default'
            );
          }
          return cells.every((cell, column) => {
            const heading = table.tHead.rows[0].cells[column].textContent;
            return (
              cell.dataset.label === heading &&
              getComputedStyle(cell, '::before').content.includes(heading) &&
              cell.getBoundingClientRect().width > 200
            );
          });
        }),
      ),
      route + ' has a clipped table or a missing mobile column heading',
    );
  }
  await page.goto('/components/chat-input/');
  const code = page.locator('main .expressive-code pre[tabindex="0"]').first();
  await code.waitFor();
  await code.focus();
  assert(await code.evaluate((el) => el === document.activeElement));
  assert(
    await code.evaluate((pre) => {
      const button = pre.closest('figure').querySelector('button[data-code]');
      const line = pre.querySelector('.ec-line');
      return (
        button.getBoundingClientRect().bottom <=
        line.getBoundingClientRect().top
      );
    }),
    'The copy button covers the first line of the mobile example',
  );
  await page.setViewportSize(desktop);
}

// Read the first layout synchronously, before a late stylesheet can hide a flash.
function watchCodeSwap(page) {
  return page.evaluateHandle(() => {
    const samples = [];
    function capture() {
      const buttons = document.querySelectorAll(
        'main .expressive-code button[data-code]',
      );
      for (const button of buttons) {
        const pre = button.closest('.frame').querySelector('pre');
        const height = pre.offsetHeight;
        if (!height) continue;
        const opacity = getComputedStyle(button).opacity;
        samples.push({ pre, height, opacity });
      }
    }
    document.addEventListener('astro:after-swap', capture, { once: true });
    return samples;
  });
}

async function checkNavigation(page, persistentMenu) {
  const heading = (name) =>
    page.getByRole('heading', { level: 1, name, exact: true }).waitFor();
  const component = async (name) => {
    await heading(name);
    await page
      .locator('astro-island:not([ssr]) .rg-example-controls')
      .waitFor();
  };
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
    const codeAtSwap = persistentMenu && (await watchCodeSwap(page));
    await link(name).click();
    await component(name);
    assert.equal(await link(name).getAttribute('aria-current'), 'page');
    if (persistentMenu) {
      const blocks = await codeAtSwap.evaluate((samples) =>
        samples.map(({ pre, height, opacity }) => [
          height,
          pre.offsetHeight,
          opacity,
        ]),
      );
      await codeAtSwap.dispose();
      assert(blocks.length > 0, `No code blocks sampled on ${name}`);
      for (const [first, settled, opacity] of blocks) {
        assert.equal(first, settled, `Code jumped on ${name}`);
        assert.equal(opacity, '0', `Copy button flashed on ${name}`);
      }
      assert.equal(await scroll(), top, 'Sidebar moved on navigation');
      assert.equal(await link('In-app chat').isVisible(), false);
    }
    assert.equal(
      await page.locator('html').getAttribute('data-theme'),
      'light',
    );
  }
  await page.goBack();
  await component('ChatInput');
  if (persistentMenu) {
    assert.equal(await scroll(), top);
    assert(await header.evaluate((el) => el.isConnected));
    assert(await pane.evaluate((el) => el.isConnected));
  }
  const reply = page
    .getByRole('group', { name: 'Example variants' })
    .getByRole('button', { name: 'reply', exact: true });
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
  await component('ChatContainer');
  await dialog.waitFor({ state: 'hidden' });
  assert.equal(await page.evaluate(() => window.scrollY), 0);
  await page.goBack();
  await page.waitForURL('**/chat-input/#api-reference');
  await heading('ChatInput');
  assert.equal(await page.evaluate(() => window.scrollY), articleTop);
  await page.goForward();
  await component('ChatContainer');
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
