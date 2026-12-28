import { expect, test } from '@playwright/test';

test('performance compares the same history without losing the reading position or draft', async ({
  page,
}) => {
  await page.goto('/?view=performance');
  const demo = page.getByRole('region', { name: 'Performance', exact: true });
  const toggle = demo.getByRole('switch', { name: 'Virtualization' });
  const log = demo.getByRole('log');
  const rows = log.locator('[data-message-id]');
  const total = demo.getByRole('progressbar', { name: 'Rows in DOM' });
  const draft = demo.getByRole('textbox');

  await expect(toggle).toBeChecked();
  await expect(total).toHaveAttribute('max', '3000');
  await expect(log.getByText(/^#3000 ·/)).toBeInViewport();
  expect(await rows.count()).toBeLessThan(200);
  await draft.fill('Keep this draft');
  await log.evaluate((el) => {
    el.scrollTop = el.scrollHeight / 2;
  });
  // Wait for the page at the new scroll offset rather than any pinned row.
  const atTop = () =>
    log.evaluate((el) => {
      const { top, bottom } = el.getBoundingClientRect();

      for (const node of el.querySelectorAll<HTMLElement>(
        '[data-message-id]',
      )) {
        const row = node.getBoundingClientRect();

        if (row.top >= top && row.bottom < bottom)
          return node.dataset.messageId;
      }

      return undefined;
    });

  await expect.poll(atTop).toMatch(/^sample-1\d{3}$/);
  const original = await atTop();

  await page.getByRole('button', { name: 'Direct chat', exact: true }).click();
  await expect(page.locator('.perf-demo [data-message-id]')).toHaveCount(0);
  await page.getByRole('button', { name: 'Performance', exact: true }).click();
  await expect.poll(atTop).toBe(original);
  await toggle.uncheck();
  await expect(rows).toHaveCount(3000);
  await expect(total).toHaveAttribute('value', '3000');
  await expect.poll(atTop).toBe(original);
  await toggle.check();
  await expect.poll(atTop).toBe(original);
  await demo.getByRole('button', { name: 'Measure both modes' }).click();
  await expect(demo.locator('dd')).toHaveText([/\d+\.\d ms/, /\d+\.\d ms/]);
  await expect(toggle).toBeChecked();
  await expect.poll(atTop).toBe(original);
  await expect(draft).toHaveValue('Keep this draft');
  await expect.poll(() => rows.count()).toBeLessThan(250);
  await expect
    .poll(async () => Number(await total.getAttribute('value')))
    .toBe(await rows.count());
});

test('generates only a valid batch, keeps manual sends and frees hidden rows', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 760 });
  await page.goto('/');
  const mode = page.getByRole('button', { name: 'Performance', exact: true });

  await mode.click();
  const demo = page.getByRole('region', { name: 'Performance', exact: true });
  const count = demo.getByRole('spinbutton', { name: /Generate messages/ });
  const log = demo.getByRole('log');
  const total = demo.getByRole('progressbar');

  await demo.getByRole('button', { name: '100', exact: true }).click();
  await expect(total).toHaveAttribute('max', '100');

  for (const value of ['0', '3001', '2.5', '']) {
    await count.fill(value);
    await demo.getByRole('button', { name: 'Generate', exact: true }).click();
    expect(
      await count.evaluate((el: HTMLInputElement) => el.validity.valid),
    ).toBe(false);
    await expect(total).toHaveAttribute('max', '100');
  }

  await count.fill('27');
  await count.press('Enter');
  await expect(log.locator('[data-message-id]')).toHaveCount(27);
  const draft = demo.getByRole('textbox');

  await draft.fill('My own message');
  await draft.press('Enter');
  await demo.getByRole('button', { name: '1,000' }).click();
  await expect(total).toHaveAttribute('max', '1001');
  await expect(log.getByText('My own message')).toBeVisible();
  await draft.fill('Unsent text');
  await page.getByRole('button', { name: 'Direct chat', exact: true }).click();
  await expect(page.locator('.perf-demo [data-message-id]')).toHaveCount(0);
  await mode.click();
  await expect(draft).toHaveValue('Unsent text');
  await expect(log.getByText('My own message')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
});
