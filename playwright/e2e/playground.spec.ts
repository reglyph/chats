import { expect, test, type Page } from '@playwright/test';

function conversations(page: Page) {
  return {
    personal: page.getByRole('region', { name: 'Личный чат', exact: true }),
    support: page.getByRole('region', { name: 'Поддержка', exact: true }),
  };
}

test('keeps multiline drafts and sends exactly once per action', async ({
  page,
}) => {
  await page.goto('/');
  const { personal, support } = conversations(page);
  const field = personal.getByRole('textbox');
  const log = personal.getByRole('log');
  const button = personal.getByRole('button', {
    name: 'Отправить',
    exact: true,
  });
  await support.getByRole('textbox').fill('Отдельный черновик');
  await field.fill('   ');
  await expect(button).toBeDisabled();
  await field.press('Enter');
  await expect(field).toHaveValue('   ');
  await field.fill('Первая');
  await field.press('Shift+Enter');
  await page.keyboard.insertText('Вторая\nТретья');
  const text = 'Первая\nВторая\nТретья';
  await expect(field).toHaveValue(text);
  await expect(log.getByText('Первая')).toHaveCount(0);

  await field.press('Enter');
  await expect(field).toHaveValue('');
  await expect(log.getByText(text)).toHaveCount(1);
  await field.fill(text);
  await button.dblclick();
  await expect(field).toBeFocused();
  await expect(log.getByText(text)).toHaveCount(2);
  await expect(
    log.getByRole('img', { name: 'Сохранено локально' }),
  ).toHaveCount(2);
  await expect(support.getByRole('textbox')).toHaveValue('Отдельный черновик');
  await expect(support.getByRole('log').getByText(text)).toHaveCount(0);
});

test('rejects one send, retains the draft and allows retry with the custom button', async ({
  page,
}) => {
  await page.goto('/');
  const { support } = conversations(page);
  const options = support.getByRole('button', { name: 'Настройки отправки' });
  const field = support.getByRole('textbox');
  const send = support.getByRole('button', { name: 'Отправить', exact: true });
  await field.fill('Перенесите доставку');
  await options.click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Заблокировать ввод').check();
  await dialog.getByLabel('Отклонить следующую отправку').check();
  await dialog.getByRole('button', { name: 'Готово' }).click();
  await expect(field).toBeDisabled();
  await expect(send).toBeDisabled();
  await options.click();
  await dialog.getByLabel('Заблокировать ввод').uncheck();
  await page.keyboard.press('Escape');
  await field.press('Enter');
  await expect(field).toHaveValue('Перенесите доставку');
  await expect(field).toHaveAccessibleDescription(/Не удалось отправить/);
  const sent = support.getByRole('log').getByText('Перенесите доставку');
  await expect(sent).toHaveCount(0);
  await send.click();
  await expect(sent).toHaveCount(1);
  await expect(field).toHaveValue('');
  await expect(support.getByRole('alert')).toHaveCount(0);
});

test('an IME confirmation and a held Enter do not submit', async ({ page }) => {
  await page.goto('/');
  const { personal } = conversations(page);
  const field = personal.getByRole('textbox');
  await field.fill('東京');
  await field.dispatchEvent('compositionstart');
  await field.dispatchEvent('keydown', { key: 'Enter', isComposing: true });
  await field.dispatchEvent('compositionend');
  await field.dispatchEvent('keydown', { key: 'Enter', repeat: true });
  await expect(field).toHaveValue('東京');
  await expect(personal.getByRole('log').getByText('東京')).toHaveCount(0);
  await field.press('Enter');
  await expect(personal.getByRole('log').getByText('東京')).toHaveCount(1);
});

test('custom content keeps its receipt and time when the other chat changes theme', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2026-03-15T12:24:00Z'));
  await page.goto('/');
  const { personal, support } = conversations(page);
  const order = support
    .locator('.rg-message')
    .filter({ hasText: 'Наушники Wave' });
  await expect(order.getByRole('img', { name: 'Прочитано' })).toBeVisible();
  await expect(order.locator('time')).toHaveText('12:11');
  const direct = personal.locator('[data-rg-theme]');
  await expect(direct).toHaveCSS('color-scheme', 'light');
  await personal.getByRole('button', { name: 'Розовый' }).click();
  await expect(direct).toHaveCSS('--rg-accent', '#c03255');
  await personal.getByRole('button', { name: 'Тёмная тема' }).click();
  await expect(direct).toHaveCSS('color-scheme', 'dark');
  await expect(direct).toHaveCSS('--rg-accent', '#ffa5bd');
  await expect(order).toHaveCSS('background-color', 'rgb(186, 171, 255)');
  await expect(order.getByRole('img', { name: 'Прочитано' })).toBeVisible();
  await expect(page.locator('body')).toHaveCSS('--rg-accent', '');
});

test('320px fits both chats and keeps the editor visible after long messages', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 680 });
  await page.goto('/');
  const { personal, support } = conversations(page);
  for (const chat of [personal, support]) {
    const field = chat.getByRole('textbox');
    await field.click();
    await expect(field).toBeInViewport();
    await field.fill('https://example.test/' + 'A'.repeat(800));
    await field.press('Enter');
    const log = chat.getByRole('log');
    await expect
      .poll(() =>
        log.evaluate((el) => el.scrollHeight - el.scrollTop - el.clientHeight),
      )
      .toBeLessThan(2);
    expect(await log.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
    await expect(field).toBeInViewport();
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
});

test('the source panel shows the actual component and restores focus', async ({
  page,
}) => {
  await page.goto('/');
  const trigger = page.getByRole('button', { name: 'Код', exact: true });
  await trigger.click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.locator('code')).toContainText(
    'export function Conversation',
  );
  await dialog.getByRole('combobox').selectOption({ label: 'Demo.tsx' });
  await expect(dialog.locator('code')).toContainText('renderBody');
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
});

test('custom CSS works by keyboard inside a host form without package styles', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Без CSS пакета' }).click();
  await expect(page).toHaveURL(/unstyled\.html$/);
  await expect(page.getByRole('region')).toHaveCSS('--rg-surface', '');
  const field = page.getByRole('textbox');
  const log = page.getByRole('log');
  const send = page.getByRole('button', { name: 'Отправить' });
  const host = page.getByRole('form');
  await host.evaluate((form) =>
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      form.dataset.submitted = 'true';
    }),
  );
  await log.focus();
  await page.keyboard.press('Tab');
  await expect(field).toBeFocused();
  await expect(field).toHaveCSS('outline-style', 'solid');
  await field.fill('Один');
  await field.press('Enter');
  await expect(log).toContainText('Один');
  await field.fill('Два');
  await page.keyboard.press('Tab');
  await expect(send).toBeFocused();
  await expect(send).toHaveCSS('outline-style', 'solid');
  await page.keyboard.press('Enter');
  await expect(log).toContainText('Два');
  await expect(field).toBeFocused();
  await expect(host).not.toHaveAttribute('data-submitted', 'true');
});
