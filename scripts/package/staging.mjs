import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { expect } from '@playwright/test';
import { startApi } from '../../examples/api/server.mjs';

// Exercise the real packaged script, including session creation, on loopback.
// The previous 0.2.0 app had no widget, so its support route must work alone.
export async function checkDelivery(version, archive, directory) {
  const script = '/chats/' + version + '/widget.js';
  const widget = readFileSync(join(directory, 'dist/widget.js'));
  const tag = readFileSync('examples/plain-html/index.html', 'utf8');
  let active = true;
  let loads = 0;
  let api;
  let browser;
  const server = createServer((request, response) => {
    response.setHeader('Cache-Control', 'no-store');
    if (request.url === script) {
      loads++;
      response.setHeader('Content-Type', 'text/javascript');
      return response.end(widget);
    }
    if (request.url === '/package.tgz') {
      response.setHeader('Content-Type', 'application/octet-stream');
      return response.end(readFileSync(archive));
    }
    response.setHeader('Content-Type', 'text/html');
    if (request.url === '/contact')
      return response.end('<h1>Contact support</h1>');
    if (request.url === '/') {
      return response.end(
        active
          ? tag
              .replace('/widget.js', script)
              .replace('127.0.0.1:4191', '127.0.0.1:' + api.address().port)
          : '<a href="/contact">Contact support</a>',
      );
    }
    response.writeHead(404).end();
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    const origin = 'http://127.0.0.1:' + server.address().port;
    api = await startApi(0, origin);
    const served = await fetch(origin + '/package.tgz');
    assert.deepEqual(
      Buffer.from(await served.arrayBuffer()),
      readFileSync(archive),
    );
    browser = await chromium.launch();
    const page = await browser.newPage();
    page.setDefaultTimeout(10000);
    const errors = [];
    page.on('pageerror', (error) => errors.push(error));
    const response = page.waitForResponse(origin + script);
    await page.goto(origin);
    assert.deepEqual(await (await response).body(), widget);
    assert.equal(
      await page.evaluate(() => globalThis.ReglyphChats.version),
      version,
    );
    const open = page.getByRole('button', { name: 'Open support' });
    await open.click();
    const field = page.getByRole('textbox', { name: 'Message' });
    await field.fill('Checking delivery');
    await field.press('Enter');
    const sent = page.getByRole('log').locator('[data-message-id]').filter({
      hasText: 'Checking delivery',
    });
    await expect(sent.getByText('Sent', { exact: true })).toBeVisible();
    await page.reload();
    await open.click();
    await expect(sent).toHaveCount(1);

    active = false;
    await page.evaluate(() => globalThis.ReglyphChats.get('store').destroy());
    await expect(open).toHaveCount(0);
    await page.reload();
    assert.equal(
      await page.evaluate(() => 'ReglyphChats' in globalThis),
      false,
    );
    await page.getByRole('link', { name: 'Contact support' }).click();
    await expect(
      page.getByRole('heading', { name: 'Contact support' }),
    ).toBeVisible();
    assert.equal(loads, 2);
    assert.deepEqual(errors, []);
    console.log(
      'Served archive and widget, sent a message and restored the fallback for',
      version,
    );
  } finally {
    await browser?.close();
    api?.close();
    server.close();
  }
}
