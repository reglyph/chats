import { expect, test } from './fixture';
import { chat } from './chat';

test('short screens keep history and the entire send button available with a reply and files', async ({
  page,
}) => {
  await page.route('**/support/session', (route) =>
    route.fulfill({
      json: {
        viewerId: 'viewer',
        dialogId: 'dialog',
        token: 'test',
        filePolicy: {
          accept: ['application/pdf'],
          maxBytes: 10000,
          maxFiles: 3,
        },
      },
    }),
  );
  let uploads = 0;

  await page.route('**/support/dialogs/dialog/attachments', (route) =>
    route.fulfill({
      json: {
        id: 'pdf-' + ++uploads,
        name: 'receipt.pdf',
        size: 10,
        kind: 'file',
      },
    }),
  );
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/plain-html/');
  await page.locator('[part=launcher]').click();
  const { field, log } = chat(page);

  await log.getByRole('button', { name: 'Reply' }).last().click();
  await field.fill('Return number ' + 'RG78A4Z'.repeat(22));
  const send = page.locator('[part=send]');
  const check = async () => {
    await expect(send).toBeEnabled();
    await expect(send).toBeInViewport({ ratio: 1 });
    await expect
      .poll(() => log.evaluate((node) => node.clientHeight))
      .toBeGreaterThan(20);
    const hits = await send.evaluate((button) => {
      const area = button.getBoundingClientRect();
      const root = button.getRootNode() as ShadowRoot;

      return [area.top + 1, area.top + area.height / 2, area.bottom - 1].every(
        (y) =>
          button.contains(root.elementFromPoint(area.x + area.width / 2, y)),
      );
    });

    expect(hits).toBe(true);
    await expect
      .poll(() =>
        page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      )
      .toBe(true);
  };

  await page.setViewportSize({ width: 320, height: 310 });
  await check();
  await page.setViewportSize({ width: 568, height: 320 });
  await check();
  await page.setViewportSize({ width: 390, height: 440 });
  await page
    .locator('input[type=file]')
    .setInputFiles(
      [1, 2, 3].map((i) => ({
        name: 'receipt-' + i + '.pdf',
        mimeType: 'application/pdf',
        buffer: Buffer.from('%PDF-test!'),
      })),
    );
  await expect.poll(() => uploads).toBe(3);
  await check();
  await page.setViewportSize({ width: 320, height: 310 });
  await check();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(field).toHaveCSS('max-block-size', '124px');
});
