import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import test from 'node:test';
import { expect } from '@playwright/test';
import { chromium } from 'playwright';

test(
  'retry a committed send without duplicating its row or losing a reply',
  { timeout: 45000 },
  async (t) => {
    const server = spawn(process.execPath, ['server.mjs', '0'], {
      cwd: import.meta.dirname,
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'inherit'],
    });
    t.after(() => server.kill());
    const [line] = await Promise.race([
      once(server.stdout, 'data'),
      once(server, 'exit').then(() => {
        throw new Error('Demo did not start');
      }),
    ]);
    const origin = line.toString().match(/http:\/\/127\.0\.0\.1:\d+/)[0];
    const browser = await chromium.launch();
    t.after(() => browser.close());
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    const requests = [];
    const receipts = [];
    let loss = 'receipt';
    await page.routeWebSocket('**/ws/customer', (client) => {
      const backend = client.connectToServer();
      client.onMessage((data) => {
        const request = JSON.parse(data);
        if (request.action === 'send') requests.push(request);
        backend.send(data);
      });
      backend.onMessage((data) => {
        const frame = JSON.parse(data);
        if (frame.event === 'message' && loss === 'both') return;
        if (frame.result?.id) {
          receipts.push(frame.result);
          if (loss) {
            loss = null;
            void client.close({ code: 4000, reason: 'Dropped receipt' });
            return;
          }
        }
        client.send(data);
      });
    });
    await page.goto(origin);
    const customer = page.getByRole('region', { name: 'Customer chat' });
    const agent = page.getByRole('region', { name: 'Agent chat' });
    const input = customer.getByRole('textbox');
    const messages = (panel, text) =>
      panel.getByRole('log').getByText(text, { exact: true });
    await expect(input).toBeEnabled();
    await expect(agent.getByRole('textbox')).toBeEnabled();

    // The sender receives the broadcast, then loses the separate receipt.
    await customer
      .getByRole('button', { name: 'Reply', exact: true })
      .last()
      .click();
    await input.fill('At six');
    await input.press('Enter');
    await expect(messages(agent, 'At six')).toHaveCount(1);
    await expect(input).toHaveValue('');
    await expect(customer.getByRole('alert')).toHaveCount(0);
    await expect.poll(() => receipts.length).toBe(1);
    assert.deepEqual(Object.keys(requests[0].draft).sort(), [
      'replyToId',
      'text',
    ]);
    assert.equal(
      JSON.parse(await page.locator('pre').last().textContent()).id,
      receipts[0].id,
    );
    await expect(input).toBeEnabled();

    // If neither frame arrives, reconnect, then retry with the same operation key.
    loss = 'both';
    const text = 'Please confirm';
    await customer
      .getByRole('button', { name: 'Reply', exact: true })
      .last()
      .click();
    await input.fill(text);
    await input.press('Enter');
    await expect(messages(agent, text)).toHaveCount(1);
    await expect(customer.getByRole('alert')).toBeVisible();
    await expect(input).toHaveValue(text);
    await expect(input).toBeEnabled();
    await expect(messages(customer, text)).toHaveCount(1);
    await input.press('Enter');
    await expect(input).toHaveValue('');
    await expect.poll(() => receipts.length).toBe(3);
    assert.equal(requests[1].operationId, requests[2].operationId);
    assert.deepEqual(requests[1].draft, requests[2].draft);
    assert.equal(requests[1].draft.replyToId, receipts[0].id);
    assert.deepEqual(receipts[1], receipts[2]);
    await expect(messages(agent, text)).toHaveCount(1);
    await expect(messages(agent, 'At six')).toHaveCount(2);

    // Sending the same body and quote again on purpose is a new operation.
    await customer
      .getByRole('button', { name: 'Reply', exact: true })
      .nth(2)
      .click();
    await input.fill(text);
    await input.press('Enter');
    await expect(messages(agent, text)).toHaveCount(2);
    assert.deepEqual(requests[2].draft, requests[3].draft);
    assert.notEqual(requests[2].operationId, requests[3].operationId);
    await page.reload();
    await expect(messages(customer, text)).toHaveCount(2);
    await expect(messages(agent, text)).toHaveCount(2);
    assert.deepEqual(errors, []);
  },
);
