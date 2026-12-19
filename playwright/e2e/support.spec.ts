import { test, expect } from '@playwright/test';
import { api, chat } from './chat';

test('a minimized support widget keeps the host form, draft and unread replies separate', async ({
  page,
  browser,
  baseURL,
  browserName,
}) => {
  const context = await browser.newContext({ baseURL });
  try {
    const agent = await context.newPage();
    const room = '/?view=http&room=widget-' + browserName;
    await page.goto(room + '&identity=visitor&widget=1');
    const input = page.getByLabel('Pickup instructions');
    await input.fill('Ring twice');
    const launcher = page.getByRole('button', { name: /Open support/ });
    await launcher.click();
    const panel = page.getByRole('dialog', { name: 'Support chat' });
    await expect(panel).toBeFocused();
    const visitor = chat(page);
    await expect(visitor.rows).toHaveCount(30);
    await visitor.send('Is my parcel on the way?');
    await visitor.field.fill('Keep this draft');
    await visitor.field.press('Escape');
    await expect(launcher).toBeFocused();
    await expect(panel).toBeHidden();
    await expect(input).toHaveValue('Ring twice');
    await input.press('Enter');
    await expect(
      page.getByRole('button', { name: 'Saved locally' }),
    ).toBeVisible();
    await agent.goto(room + '&identity=agent');
    const support = chat(agent);
    await expect(support.log).toContainText('Is my parcel on the way?');
    await support.send('Yes, it is with the courier.');
    await expect(launcher).toHaveAccessibleName(
      'Open support, 1 unread message',
    );
    await expect(support.rows.last()).not.toContainText('Seen');
    await page.setViewportSize({ width: 320, height: 740 });
    await launcher.click();
    await expect(visitor.log).toContainText('Yes, it is with the courier.');
    await expect(visitor.field).toHaveValue('Keep this draft');
    await expect(support.rows.last()).toContainText('Seen');
    await expect(visitor.field).toBeInViewport();
    expect(
      await panel.evaluate((n) => n.scrollWidth - n.clientWidth),
    ).toBeLessThanOrEqual(1);
    await page.getByRole('button', { name: 'Minimize support' }).click();
    await expect(launcher).toHaveAccessibleName('Open support');
    await expect(input).toHaveValue('Ring twice');
    await input.press('Escape');
    await expect(input).toBeFocused();
  } finally {
    await context.close();
  }
});

test('the widget uses the full unread count and waits for the page to show the last row', async ({
  page,
  browserName,
  request,
}) => {
  const widgetId = 'counter-' + browserName;
  const session = await request.post(api + '/session', {
    headers: { authorization: 'Bearer demo-agent' },
    data: { widgetId },
  });
  expect(session.ok()).toBe(true);
  const { token } = await session.json();
  for (let n = 0; n < 31; n++) {
    const response = await request.post(api + '/dialogs/a/messages', {
      headers: { authorization: 'Bearer ' + token },
      data: { text: 'Update ' + n, clientId: 'update-' + n },
    });
    expect(response.ok()).toBe(true);
  }
  await page.setViewportSize({ width: 320, height: 530 });
  await page.goto('/?view=http&widget=1&room=' + widgetId);
  const launcher = page.getByRole('button', {
    name: 'Open support, 31 unread messages',
  });
  await expect(launcher).toBeVisible();
  await launcher.click();
  await expect(chat(page).rows).toHaveCount(30);
  await expect(page.getByText('31 unread', { exact: true })).toHaveCount(0);
  await page.evaluate(() =>
    window.scrollTo(0, document.documentElement.scrollHeight),
  );
  await expect(chat(page).log).not.toBeInViewport();
  const response = await request.post(api + '/dialogs/a/messages', {
    headers: { authorization: 'Bearer ' + token },
    data: { text: 'Off screen', clientId: 'latest' },
  });
  expect(response.ok()).toBe(true);
  const latest = chat(page).rows.last();
  await expect(latest).toContainText('Off screen');
  await expect(page.getByText('1 unread', { exact: true })).toBeVisible();
  await latest.scrollIntoViewIfNeeded();
  await expect(page.getByText('1 unread', { exact: true })).toHaveCount(0);
});
