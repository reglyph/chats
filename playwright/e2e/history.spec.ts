import { expect, test, type Locator } from '@playwright/test';

function anchor(log: Locator) {
  return log.evaluate((node) => {
    const top = node.getBoundingClientRect().top;
    const row = Array.from(
      node.querySelectorAll<HTMLElement>('[data-message-id]'),
    ).find((element) => element.getBoundingClientRect().bottom > top)!;
    return {
      id: row.dataset.messageId,
      offset: row.getBoundingClientRect().top - top,
    };
  });
}

async function expectAnchor(
  log: Locator,
  expected: Awaited<ReturnType<typeof anchor>>,
) {
  await expect
    .poll(async () => {
      const current = await anchor(log);
      return current.id === expected.id
        ? Math.abs(current.offset - expected.offset)
        : Infinity;
    })
    .toBeLessThanOrEqual(2);
}

test('joins three pages and retains the reading position through late media and new messages', async ({
  page,
  browser,
  browserName,
  baseURL,
}) => {
  const agent = await browser.newPage({ baseURL });
  const room = '/?view=http&room=history-' + browserName;
  await page.goto(room);
  const log = page.getByRole('log');
  const rows = log.locator('[data-message-id]');
  await expect(rows).toHaveCount(30);
  for (const boundary of [60, 30]) {
    // Capture the offset before allowing the request to complete.
    let release!: () => void;
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route(
      /messages\?.*before=/,
      async (route) => {
        await held;
        await route.continue();
      },
      { times: 1 },
    );
    await log.evaluate((node) => {
      node.scrollTop = 0;
    });
    await expect(log.getByText('Loading older messages')).toBeVisible();
    // Read a partially visible row while the request is in flight.
    await log.evaluate(
      (node) =>
        new Promise<void>((resolve) => {
          node.addEventListener('scroll', () => resolve(), { once: true });
          node.scrollTop = 218;
        }),
    );
    const before = await anchor(log);
    release();
    await expect(rows).toHaveCount(120 - boundary);
    await expectAnchor(log, before);
    const group = log.locator('.rg-message-group').filter({
      has: page.locator('[data-message-id="remote-m-' + boundary + '"]'),
    });
    await expect(
      group.locator('[data-message-id="remote-m-' + (boundary + 1) + '"]'),
    ).toHaveCount(1);
  }
  await expect(log.locator('.rg-separator')).toHaveCount(5);
  await expect(
    log.getByRole('button', { name: 'Load older messages' }),
  ).toHaveCount(0);

  const reading = await anchor(log);
  // A custom body above the viewport changes height after the last page joins.
  const height = await rows.first().evaluate(async (row) => {
    const image = new Image();
    image.alt = 'Pickup map';
    row.append(image);
    const before = image.getBoundingClientRect().height;
    image.src =
      'data:image/svg+xml,' +
      encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="100"/>',
      );
    await image.decode();
    return [before, image.getBoundingClientRect().height];
  });
  expect(height[0]).toBeGreaterThan(0);
  expect(height[1]).toBe(height[0]);
  await expectAnchor(log, reading);

  await agent.goto(room + '&identity=agent&format=alternate');
  const input = agent.getByRole('textbox', { name: 'Message' });
  for (const text of ['Your order is ready.', 'See you soon.']) {
    await input.fill(text);
    await input.press('Enter');
  }
  await expect(rows).toHaveCount(92);
  const latest = agent.getByRole('log').locator('[data-message-id]').last();
  await expect(latest).toContainText('Delivered');
  await expect(page.getByText('2 unread')).toBeVisible();
  const jump = page.getByRole('button', { name: 'New messages' });
  await expect(jump).toHaveCount(1);
  await expectAnchor(log, reading);
  await page.getByRole('button', { name: 'Support', exact: true }).click();
  await page.getByRole('button', { name: 'HTTP', exact: true }).click();
  await expectAnchor(log, reading);
  await jump.click();
  await expect(log).toBeFocused();
  await expect(jump).toHaveCount(0);
  await expect(latest).toContainText('Seen');
  await expect(page.getByText('2 unread')).toHaveCount(0);
  await log.evaluate((node) => {
    node.scrollTop = node.scrollHeight - node.clientHeight - 48;
  });
  await input.fill('Bring your order number.');
  await input.press('Enter');
  await expect(rows).toHaveCount(93);
  await expect
    .poll(() =>
      log.evaluate(
        (node) => node.scrollHeight - node.scrollTop - node.clientHeight,
      ),
    )
    .toBeLessThanOrEqual(1);
  await agent.close();
});

test('older page failure keeps the history and draft available for a keyboard retry', async ({
  page,
  browserName,
}) => {
  await page.goto('/?view=http&room=older-' + browserName);
  const log = page.getByRole('log');
  const field = page.getByRole('textbox', { name: 'Message' });
  await field.fill('Keep this');
  await page.route(/messages\?.*before=/, (route) => route.abort(), {
    times: 1,
  });
  await log.focus();
  await log.press('Home');
  await expect(log.getByRole('alert')).toHaveText(
    'Could not load older messages.',
  );
  await expect(log.locator('[data-message-id]')).toHaveCount(30);
  await log.getByRole('button', { name: 'Retry' }).press('Enter');
  await expect(log.locator('[data-message-id]')).toHaveCount(60);
  await expect(field).toHaveValue('Keep this');
});
