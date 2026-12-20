import { expect, test } from '@playwright/test';

test('switches conversations without losing drafts or files', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1360, height: 940 });
  await page.goto('/?view=chats');
  const chats = page.getByRole('region', { name: 'Chats preview' });
  const log = chats.getByRole('log');
  const input = chats.getByRole('textbox');
  const search = chats.getByRole('searchbox');
  const danila = chats.getByRole('button', { name: /Danila P\./ });
  const kristina = chats.getByRole('button', { name: /Kristina S\./ });
  await expect(log.getByText('How about next weekend?')).toBeVisible();
  await expect(danila).toHaveAttribute('aria-current', 'true');
  await expect(danila.getByLabel('Seen')).toBeVisible();
  await expect(danila.locator('time')).toHaveAttribute(
    'title',
    /\d{4}.+\d\d:\d\d:\d\d/,
  );
  await page.evaluate(() => document.fonts.ready);
  if (info.project.name === 'chromium') {
    await page.screenshot({ path: info.outputPath('chats.png') });
  }
  await input.fill('See you tomorrow!');
  await chats.locator('input[type=file]').setInputFiles({
    name: 'Schedule.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('10 AM'),
  });
  await search.fill('Kristina');
  await expect(danila).toHaveCount(0);
  await expect(kristina.getByLabel('2 unread messages')).toBeVisible();
  await kristina.click();
  await expect(kristina.getByLabel('2 unread messages')).toHaveCount(0);
  await expect(input).toHaveValue('');
  const transfer = await page.evaluateHandle(() => {
    const data = new DataTransfer();
    data.items.add(new File(['hello'], 'Notes.txt', { type: 'text/plain' }));
    return data;
  });
  await log.dispatchEvent('drop', { dataTransfer: transfer });
  await expect(chats.getByText('Notes.txt', { exact: true })).toBeVisible();
  await expect(
    chats.getByText('Schedule.txt', { exact: true }),
  ).not.toBeVisible();
  await chats.getByRole('button', { name: 'Conversation actions' }).click();
  await chats.getByRole('button', { name: 'Mute chat' }).click();
  await expect(kristina.getByLabel('Muted')).toBeVisible();
  await search.clear();
  await danila.click();
  await expect(input).toHaveValue('See you tomorrow!');
  await expect(chats.getByText('Notes.txt', { exact: true })).not.toBeVisible();
  await chats.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(log.getByText('See you tomorrow!')).toBeVisible();
  await expect(log.getByText('Schedule.txt', { exact: true })).toBeVisible();
  await expect(danila).toContainText('See you tomorrow!');
  await expect(danila.getByLabel('Saved locally')).toBeVisible();
  await expect(log.locator('[data-animation="fade"]')).toHaveCount(1);
  await expect(page.locator('[aria-modal=true]')).toHaveCount(0);
});

test('opens the conversation and returns to search on a narrow screen', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Chats', exact: true }).click();
  const chats = page.getByRole('region', { name: 'Chats preview' });
  const search = chats.getByRole('searchbox');
  await expect(search).toBeVisible();
  await expect(chats.getByRole('log')).toHaveCount(0);
  await chats.getByRole('button', { name: /Danila P\./ }).click();
  await expect(chats.getByRole('textbox')).toBeVisible();
  await expect(search).not.toBeVisible();
  const log = chats.getByRole('log');
  await expect
    .poll(() =>
      log.evaluate((el) => el.scrollHeight - el.clientHeight - el.scrollTop),
    )
    .toBeLessThanOrEqual(1);
  if (info.project.name === 'chromium')
    await page.screenshot({ path: info.outputPath('chats-mobile.png') });
  await chats.getByRole('button', { name: 'Back to chats' }).click();
  await expect(search).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
});

test('applies the selected clock, date labels, animation and disabled state', async ({
  page,
}, info) => {
  await page.goto('/');
  const panel = page.locator('.demo:not([hidden]) .panel');
  const time = panel.locator('time').first();
  const iso = await time.getAttribute('datetime');
  await page.getByRole('button', { name: 'Chat settings' }).click();
  const options = page.getByRole('dialog', { name: 'Chat settings' });
  if (info.project.name === 'chromium')
    await page.screenshot({ path: info.outputPath('chats-preferences.png') });
  await options.getByLabel('Time zone').selectOption('Asia/Tokyo');
  await options.getByLabel('Day separators').selectOption('off');
  await options.getByLabel('New messages').selectOption('slide');
  await options.getByRole('button', { name: 'Done' }).click();
  const clock = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Tokyo',
    timeStyle: 'short',
  });
  await expect(time).toHaveText(clock.format(new Date(iso!)));
  await expect(time).toHaveAttribute('title', /\d{4}.+\d\d:\d\d:\d\d/);
  await expect(panel.locator('.rg-separator')).toHaveCount(0);
  const input = panel.getByRole('textbox');
  await input.fill('Check settings');
  await expect(input).toHaveCSS('outline-style', 'none');
  await expect(input).not.toHaveCSS('box-shadow', 'none');
  await input.press('Enter');
  const last = panel.locator('[data-message-id]').last();
  await expect(last).toHaveAttribute('data-animation', 'slide');
  await expect(last.locator('.rg-message')).toHaveCSS(
    'animation-name',
    'rg-message-in',
  );
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(last.locator('.rg-message')).toHaveCSS('animation-name', 'none');
  await last.focus();
  await expect(last).toHaveCSS('outline-style', 'none');
  await panel.getByRole('button', { name: 'Send settings' }).click();
  await panel.getByLabel('Disable input').check();
  await expect(input).toBeDisabled();
  await expect(panel.locator('.rg-chat-input')).toHaveCSS('opacity', '0.48');
});
