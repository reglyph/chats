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
    let historyAvailable = false;
    let historyAttempts = 0;
    let loss = 'receipt';
    await page.routeWebSocket('**/ws/customer', (client) => {
      const backend = client.connectToServer();
      client.onMessage((data) => {
        const request = JSON.parse(data);
        if (request.action === 'history' && !historyAvailable) {
          historyAttempts++;
          client.send(
            JSON.stringify({ seq: request.seq, error: 'History unavailable' }),
          );
          return;
        }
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
    // A connected socket can outlive a failed initial history request.
    const retry = customer.getByRole('button', { name: 'Retry', exact: true });
    await expect(retry).toBeVisible({ timeout: 15000 });
    await expect(customer.getByText('Connected')).toBeVisible();
    await expect(input).toBeDisabled();
    assert.equal(historyAttempts, 4);
    assert.equal(requests.length, 0);
    historyAvailable = true;
    await retry.click();
    await expect(input).toBeEnabled();
    await expect(retry).toHaveCount(0);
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
    // The README's small HTTP client receives a full row from the same
    // service. The WebSocket agent sees a single write, including its quote.
    const quick = await browser.newPage();
    quick.on('pageerror', (error) => errors.push(error.message));
    await quick.goto(origin + '/quick');
    const field = quick.getByRole('textbox');
    await field.fill('Via HTTP');
    const receipt = quick.waitForResponse(origin + '/api/messages');
    await field.press('Enter');
    const response = await receipt;
    assert.equal(response.status(), 201);
    assert.deepEqual(response.request().postDataJSON(), { text: 'Via HTTP' });
    const row = await response.json();
    assert.equal(row.type, 'outgoing');
    assert.ok(row.id && Number.isFinite(Date.parse(row.createdAt)));
    await expect(messages(agent, 'Via HTTP')).toHaveCount(1);
    await quick.getByRole('button', { name: 'Reply', exact: true }).click();
    await field.fill('With a quote');
    const reply = quick.waitForResponse(origin + '/api/messages');
    await field.press('Enter');
    const sent = await reply;
    assert.deepEqual(sent.request().postDataJSON(), {
      text: 'With a quote',
      replyToId: row.id,
    });
    assert.equal((await sent.json()).replyTo.excerpt, 'Via HTTP');
    await expect(messages(agent, 'With a quote')).toHaveCount(1);
    await expect(field).toHaveValue('');

    const tooLong = 'x'.repeat(2001);
    await field.fill(tooLong);
    await field.press('Enter');
    await expect(quick.getByRole('alert')).toBeVisible();
    await expect(field).toHaveValue(tooLong);
    await expect(messages(agent, tooLong)).toHaveCount(0);
    assert.deepEqual(errors, []);
  },
);
