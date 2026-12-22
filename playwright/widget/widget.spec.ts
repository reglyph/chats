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
