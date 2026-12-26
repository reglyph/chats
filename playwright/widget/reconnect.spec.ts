import { expect, test } from './fixture';
import { chat } from './chat';

test('open refocuses a visible panel without disturbing its editor', async ({
  page,
}) => {
  await page.goto('/plain-html/');
  const open = () =>
    page.evaluate(() => window.ReglyphChats!.get('store')!.open());
  const panel = page.getByRole('dialog');
  const { field } = chat(page);
  await open();
  await expect(panel).toBeFocused();
  await field.fill('Keep typing');
  await open();
  await expect(field).toBeFocused();
  await page.evaluate(() =>
    document.body.appendChild(document.createElement('button')).focus(),
  );
  await expect(panel).not.toBeFocused();
  await open();
  await expect(panel).toBeFocused();
  await expect(field).toHaveValue('Keep typing');
});

test('retrying history and a rejected send leaves Escape available', async ({
  page,
}) => {
  const fail = {
    status: 503,
    json: { scope: 'operation', code: 'BUSY', rejected: true, retryable: true },
  };
  await page.route(
    '**/support/dialogs/dialog/messages?*',
    (route) => route.fulfill(fail),
    { times: 1 },
  );
  await page.route(
    '**/support/dialogs/dialog/messages',
    (route) => route.fulfill(fail),
    { times: 1 },
  );
  await page.goto('/plain-html/');
  const launcher = page.locator('[part=launcher]');
  await launcher.click();
  const view = chat(page);
  await view.retry.press('Enter');
  await expect(view.field).toBeEnabled();
  await expect(page.getByRole('dialog')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(launcher).toBeFocused();
  await launcher.press('Enter');
  await view.send('Please retry');
  await view.retry.press('Enter');
  await expect(view.rows.last()).toContainText('Sent');
  await expect(page.getByRole('dialog')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(launcher).toBeFocused();
});

test('a session error hides the draft until the same dialog reconnects', async ({
  page,
}) => {
  let expire!: () => void;
  const wait = new Promise<void>((resolve) => {
    expire = resolve;
  });
  await page.route(
    '**/support/dialogs/dialog/events?*',
    async (route) => {
      await wait;
      await route.fulfill({
        status: 401,
        json: { scope: 'session', code: 'EXPIRED', retryable: false },
      });
    },
    { times: 1 },
  );
  await page.goto('/plain-html/');
  await page.locator('[part=launcher]').click();
  const { field, rows } = chat(page);
  await field.fill('Unsent message');
  expire();
  const reconnect = page.getByRole('button', { name: 'Reconnect' });
  await expect(reconnect).toBeVisible();
  await expect(field).toHaveValue('');
  await expect(rows).toHaveCount(0);
  await reconnect.press('Enter');
  await expect(field).toHaveValue('Unsent message');
  await expect(rows).toHaveCount(30);
  await expect(page.getByRole('dialog')).toBeFocused();
});
