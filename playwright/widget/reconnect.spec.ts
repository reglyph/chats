import type { Page } from '@playwright/test';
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

async function expireWhileTyping(page: Page) {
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
  await chat(page).field.fill('Unsent message');

  return expire;
}

test('a session error hides the draft until the same dialog reconnects', async ({
  page,
}) => {
  const expire = await expireWhileTyping(page);
  const { field, rows } = chat(page);

  expire();
  const reconnect = page.getByRole('button', { name: 'Reconnect' });

  await expect(reconnect).toBeVisible();
  await expect(page.getByRole('dialog')).toBeFocused();
  await expect(field).toHaveValue('');
  await expect(rows).toHaveCount(0);
  await reconnect.press('Enter');
  await expect(field).toHaveValue('Unsent message');
  await expect(rows).toHaveCount(30);
  await expect(page.getByRole('dialog')).toBeFocused();
});

test('a reply chosen before typing survives reconnection and sends the original ID', async ({
  page,
}) => {
  const expire = await expireWhileTyping(page);
  const { field, log } = chat(page);

  await field.clear();
  await log.getByRole('button', { name: 'Reply' }).last().click();
  await expect(field).toHaveAccessibleDescription(/Message 29/);
  expire();
  const reconnect = page.getByRole('button', { name: 'Reconnect' });

  await expect(reconnect).toBeVisible();
  await expect(field).not.toHaveAccessibleDescription(/Message 29/);
  await reconnect.press('Enter');
  await expect(field).toHaveValue('');
  await expect(field).toHaveAccessibleDescription(/Message 29/);
  const outgoing = page.waitForRequest(
    (request) =>
      request.method() === 'POST' && request.url().endsWith('/messages'),
  );

  await chat(page).send('Confirmed');
  expect((await outgoing).postDataJSON().replyToId).toBe('30');
});

test('a session error keeps Escape available while navigating replies', async ({
  page,
}) => {
  const expire = await expireWhileTyping(page);
  const { field, log } = chat(page);

  await field.press('Alt+ArrowUp');
  await expect(log.getByRole('button', { name: 'Reply' }).last()).toBeFocused();
  expire();
  await expect(page.getByRole('button', { name: 'Reconnect' })).toBeVisible();
  await expect(page.getByRole('dialog')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('[part=launcher]')).toBeFocused();
});

for (const action of ['Send', 'Cancel reply']) {
  test(`session expiry keeps Escape available from ${action}`, async ({
    page,
  }) => {
    const expire = await expireWhileTyping(page);
    const { field, log } = chat(page);

    if (action === 'Send') await field.press('Tab');
    else {
      await log.getByRole('button', { name: 'Reply' }).last().click();
      await page.getByRole('button', { name: action }).focus();
    }

    await expect(
      page.getByRole('button', { name: action, exact: true }),
    ).toBeFocused();
    expire();
    await expect(page.getByRole('button', { name: 'Reconnect' })).toBeVisible();
    await expect(page.getByRole('dialog')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.locator('[part=launcher]')).toBeFocused();
  });
}

test('session expiry keeps focus on the persistent close button', async ({
  page,
}) => {
  const expire = await expireWhileTyping(page);
  const close = page.locator('[part=close]');

  await close.focus();
  expire();
  await expect(page.getByRole('button', { name: 'Reconnect' })).toBeVisible();
  await expect(close).toBeFocused();
});

test('a session error does not pull focus away from the host page', async ({
  page,
}) => {
  const expire = await expireWhileTyping(page);

  await page.evaluate(() =>
    document.body.appendChild(document.createElement('input')).focus(),
  );
  expire();
  await expect(page.getByRole('button', { name: 'Reconnect' })).toBeVisible();
  await expect(page.locator('body > input')).toBeFocused();
});
