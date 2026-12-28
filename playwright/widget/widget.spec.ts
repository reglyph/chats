import { expect, test } from './fixture';
import type { Page } from '@playwright/test';
import { chat } from './chat';
test('loads only on first open, sends, confirms, restores and destroys', async ({
  page,
}) => {
  const sessions: string[] = [];

  page.on('request', (req) => {
    if (req.url().endsWith('/session')) sessions.push(req.url());
  });
  await page.goto('/plain-html/');
  expect(sessions).toHaveLength(0);
  const button = page.locator('[part=launcher]');

  await button.click();
  const view = chat(page);

  await view.send('Test delivery');
  await expect(view.rows).toHaveCount(31);
  await expect(view.rows.last()).toContainText('Sent');
  await view.field.fill('unsent');
  await page.keyboard.press('Escape');
  await expect(button).toBeFocused();
  await button.click();
  await expect(view.field).toHaveValue('unsent');
  expect(sessions).toHaveLength(1);
  await page.reload();
  await button.click();
  await expect(view.rows).toHaveCount(31);
  await expect(view.rows.last()).toContainText('Test delivery');
  await page.evaluate(() => window.ReglyphChats!.get('store')!.destroy());
  await expect(button).toHaveCount(0);
});

async function openDocuments(page: Page) {
  await page.route('**/support/dialogs/dialog/messages?*', (route) =>
    route.fulfill({
      json: {
        items: [
          {
            id: 'm1',
            senderId: 'agent',
            seq: 1,
            version: 1,
            createdAt: '2026-03-04T20:30:00Z',
            delivery: 'seen',
            body: '',
            attachments: [
              { id: 'note', kind: 'file', name: 'note.txt', size: 5 },
              { id: 'pdf', kind: 'file', name: 'order.pdf', size: 32000 },
            ],
          },
        ],
        before: null,
        after: '1',
      },
    }),
  );
  await page.goto('/plain-html/');
  await page.locator('[part=launcher]').click();

  return chat(page);
}

test('fetches only the selected document and accepts text with a charset', async ({
  page,
}) => {
  const requests: string[] = [];

  await page.route('**/support/dialogs/dialog/attachments/*', (route) => {
    requests.push(new URL(route.request().url()).pathname);

    return route.fulfill({
      contentType: 'text/plain; charset=utf-8',
      body: 'hello',
    });
  });
  const { log } = await openDocuments(page);
  const note = log.getByRole('button', { name: /Load file note\.txt/ });

  await expect(note).toBeVisible();
  expect(requests).toEqual([]);
  await note.press('Enter');
  await expect(log.getByRole('link', { name: 'Open note.txt' })).toBeFocused();
  await expect(
    log.getByRole('link', { name: 'Download note.txt' }),
  ).toHaveAttribute('download', 'note.txt');
  await expect(
    log.getByRole('button', { name: /Load file order\.pdf/ }),
  ).toBeVisible();
  expect(requests).toEqual(['/support/dialogs/dialog/attachments/note']);
  await page.keyboard.press('Escape');
  await expect(page.locator('[part=launcher]')).toBeFocused();
});

test('keeps focus during a download, offers retry and respects a move to the composer', async ({
  page,
}) => {
  let finish!: () => void;
  const held = new Promise<void>((resolve) => {
    finish = resolve;
  });
  let attempts = 0;

  await page.route(
    '**/support/dialogs/dialog/attachments/pdf',
    async (route) => {
      if (++attempts === 1)
        return route.fulfill({
          status: 503,
          json: { scope: 'operation', code: 'OFFLINE', retryable: true },
        });

      await held;
      await route.fulfill({ contentType: 'application/pdf', body: 'pdf' });
    },
  );
  const { log, field } = await openDocuments(page);

  await log
    .getByRole('button', { name: /Load file order\.pdf/ })
    .press('Enter');
  const retry = log.getByRole('button', { name: /Retry download order\.pdf/ });

  await expect(retry).toBeFocused();
  await retry.press('Enter');
  await expect(log.getByText('Loading file')).toBeVisible();
  await expect(log.locator(':focus')).toHaveCount(1);
  await field.focus();
  finish();
  await expect(log.getByRole('link', { name: 'Open order.pdf' })).toBeVisible();
  await expect(field).toBeFocused();
});
