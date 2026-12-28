import { expect, test, type Page } from '@playwright/test';

const pdf = {
  name: 'Itinerary.pdf',
  mimeType: 'application/pdf',
  buffer: Buffer.from('%PDF-1.7\n1 0 obj\n<<>>\nendobj\n%%EOF'),
};

// Distinct sizes and colors make ordering and crop failures easier to spot.
async function photos(page: Page) {
  const buffers = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d')!;

    return [
      ['#fdb684', '#785791', '#38325d'],
      ['#7bd8e8', '#378e9f', '#155066'],
      ['#efa589', '#df654e', '#872e45'],
      ['#a8b8ff', '#524e9b', '#2d286a'],
      ['#fed87f', '#50ad87', '#146956'],
    ].map(([sky, back, front], index) => {
      const w = (canvas.width = index === 0 ? 240 : 360);
      const h = (canvas.height = index === 0 ? 360 : 240);
      const gradient = context.createLinearGradient(0, 0, 0, h);

      gradient.addColorStop(0, sky);
      gradient.addColorStop(1, '#fff8cb');
      context.fillStyle = gradient;
      context.fillRect(0, 0, w, h);
      context.fillStyle = '#fff6db';
      context.beginPath();
      context.arc(w * (0.32 + index * 0.09), h * 0.35, 29, 0, Math.PI * 2);
      context.fill();
      [back, front].forEach((color, layer) => {
        context.beginPath();
        context.moveTo(0, h);

        for (let x = 0; x <= w; x++) {
          context.lineTo(
            x,
            h *
              (0.6 +
                layer * 0.19 +
                0.11 * Math.sin(x / 54 + index + layer * 3)),
          );
        }

        context.lineTo(w, h);
        context.fillStyle = color;
        context.fill();
      });

      return canvas.toDataURL('image/png').split(',')[1];
    });
  });

  return buffers.map((data, index) => ({
    name: 'View-' + (index + 1) + '.png',
    mimeType: 'image/png',
    buffer: Buffer.from(data, 'base64'),
  }));
}

test('the built-in picker adds files, retains a rejected draft and opens a nonmodal photo popup', async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 1280, height: 980 });
  await page.goto('/');
  const chat = page
    .getByRole('region', { name: 'Support', exact: true })
    .locator('.panel');
  const picker = chat.locator('input[type=file]');
  const field = chat.getByRole('textbox', { name: 'Message' });
  const send = chat.getByRole('button', { name: 'Send', exact: true });
  const images = await photos(page);

  await picker.setInputFiles(images.slice(0, 3));
  await picker.setInputFiles([pdf, images[3]]);
  await chat
    .getByRole('button', { name: 'Remove attachment View-4.png' })
    .click();
  await field.fill('Views along the trail');

  if (testInfo.project.name === 'chromium')
    await chat.screenshot({ path: testInfo.outputPath('draft.png') });

  await chat.getByRole('button', { name: 'Send settings' }).click();
  await expect(page.locator(':modal')).toHaveCount(0);
  await chat.getByLabel('Reject next message').check();
  await field.click();
  await expect(chat.getByRole('dialog')).toHaveCount(0);
  await send.click();
  await expect(chat.getByRole('alert')).toBeVisible();
  await expect(
    chat.getByRole('button', { name: /Remove attachment/ }),
  ).toHaveCount(4);
  await field.press('Enter');
  const row = chat
    .locator('[data-message-id]')
    .filter({ hasText: 'Views along the trail' });

  await expect(row).toHaveCount(1);
  const album = row.locator('.rg-message__media_album');
  const tiles = album.locator('img');

  await expect(tiles).toHaveCount(3);
  await expect
    .poll(async () =>
      tiles.evaluateAll((img) => img[0].clientHeight / img[1].clientHeight),
    )
    .toBeGreaterThan(1.9);
  const link = row.getByRole('link', { name: 'Download Itinerary.pdf' });

  await expect(link).toHaveAttribute('download', pdf.name);
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    link.click(),
  ]);

  expect(download.suggestedFilename()).toBe(pdf.name);
  expect(await download.failure()).toBeNull();

  if (testInfo.project.name === 'chromium')
    await chat.screenshot({ path: testInfo.outputPath('album.png') });

  const first = album.getByRole('link', { name: 'Open View-1.png' });

  await first.click();
  const popup = chat.getByRole('dialog');

  await expect(popup).toHaveAccessibleName('View-1.png');
  await expect(page.locator(':modal, [aria-modal=true]')).toHaveCount(0);
  await page.keyboard.press('ArrowRight');
  await expect(popup).toHaveAccessibleName('View-2.png');

  if (testInfo.project.name === 'chromium')
    await popup.screenshot({ path: testInfo.outputPath('photo.png') });

  await popup.getByRole('button', { name: 'Previous image' }).click();
  await expect(popup).toHaveAccessibleName('View-1.png');
  await page.keyboard.press('Escape');
  await expect(first).toBeFocused();
  await expect(popup).toHaveCount(0);
  await page.setViewportSize({ width: 320, height: 740 });
  await picker.setInputFiles(images);
  await expect(send).toBeEnabled();
  await send.click();
  const last = chat.locator('[data-message-id]').last();

  await expect(last.locator('.rg-message__media_album img')).toHaveCount(5);
  await last
    .locator('img')
    .evaluateAll((nodes) =>
      Promise.all(nodes.map((node) => (node as HTMLImageElement).decode())),
    );
  await expect
    .poll(() =>
      chat
        .getByRole('log')
        .evaluate(
          (node) => node.scrollHeight - node.clientHeight - node.scrollTop,
        ),
    )
    .toBeLessThanOrEqual(1);
  await expect
    .poll(() =>
      chat
        .getByRole('log')
        .evaluate((node) => node.scrollWidth - node.clientWidth),
    )
    .toBe(0);

  if (testInfo.project.name === 'chromium')
    await chat.screenshot({ path: testInfo.outputPath('mobile.png') });
});

test('a chat drop and a paste stay in their own draft and the full album fits a narrow log', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Compare', exact: true }).click();
  const support = page.getByRole('region', { name: 'Support', exact: true });
  const direct = page.getByRole('region', { name: 'Direct chat', exact: true });
  const images = await photos(page);
  const transfer = await page.evaluateHandle(() => {
    const data = new DataTransfer();

    data.items.add(new File(['hello'], 'a.txt', { type: 'text/plain' }));

    return data;
  });
  const log = direct.getByRole('log');

  await log.dispatchEvent('dragover', { dataTransfer: transfer });
  await expect(direct.getByText('Drop files here')).toBeVisible();
  await log.dispatchEvent('drop', { dataTransfer: transfer });
  await expect(direct.getByText('a.txt', { exact: true })).toBeVisible();
  await direct.getByRole('textbox', { name: 'Message' }).evaluate((node) => {
    const data = new DataTransfer();

    data.items.add(new File(['hello'], 'b.txt', { type: 'text/plain' }));
    const paste = new Event('paste', { bubbles: true, cancelable: true });

    Object.defineProperty(paste, 'clipboardData', { value: data });
    node.dispatchEvent(paste);
  });
  await expect(direct.getByText('b.txt', { exact: true })).toBeVisible();
  await expect(
    support.getByRole('button', { name: /Remove attachment/ }),
  ).toHaveCount(0);
  await direct.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(log.getByRole('link', { name: /Download/ })).toHaveCount(2);
  await direct
    .locator('input[type=file]')
    .setInputFiles([...images, ...images]);
  await direct.getByRole('button', { name: 'Send', exact: true }).click();
  const tiles = log.locator('.rg-message__media_album img');

  await expect(tiles).toHaveCount(10);
  await expect
    .poll(() =>
      tiles.evaluateAll((nodes) =>
        nodes.every((node) => node.clientWidth > 24 && node.clientHeight > 24),
      ),
    )
    .toBe(true);
  expect(
    await log.evaluate((node) => node.scrollWidth - node.clientWidth),
  ).toBe(0);
});
