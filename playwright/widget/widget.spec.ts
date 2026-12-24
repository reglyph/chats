import { expect, test } from './fixture';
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

test('fetches only the selected document and accepts text with a charset', async ({
  page,
}) => {
  const requests: string[] = [];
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
  await page.route('**/support/dialogs/dialog/attachments/*', (route) => {
    requests.push(new URL(route.request().url()).pathname);
    return route.fulfill({
      contentType: 'text/plain; charset=utf-8',
      body: 'hello',
    });
  });
  await page.goto('/plain-html/');
  await page.locator('[part=launcher]').click();
  const log = chat(page).log;
  const note = log.getByRole('button', { name: /Load file note\.txt/ });
  await expect(note).toBeVisible();
  expect(requests).toEqual([]);
  await note.press('Enter');
  await expect(
    log.getByRole('link', { name: 'Download note.txt' }),
  ).toHaveAttribute('download', 'note.txt');
  await expect(
    log.getByRole('button', { name: /Load file order\.pdf/ }),
  ).toBeVisible();
  expect(requests).toEqual(['/support/dialogs/dialog/attachments/note']);
});
