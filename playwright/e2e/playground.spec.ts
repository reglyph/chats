import { expect, test, type Page } from '@playwright/test';

function conversations(page: Page) {
  const modes = page.getByRole('group', { name: 'Preview mode' });

  return {
    mode: (name: 'Support' | 'Direct chat' | 'Compare') =>
      modes.getByRole('button', { name, exact: true }),
    direct: page.getByRole('region', { name: 'Direct chat', exact: true }),
    support: page.getByRole('region', { name: 'Support', exact: true }),
  };
}

test('keeps multiline drafts and sends exactly once per action', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const { direct, support, mode } = conversations(page);

  await mode('Compare').click();
  const field = direct.getByRole('textbox', { name: 'Message' });
  const log = direct.getByRole('log', { name: 'Messages' });
  const button = direct.getByRole('button', {
    name: 'Send',
    exact: true,
  });

  await support
    .getByRole('textbox', { name: 'Message' })
    .fill('Separate draft');
  await field.fill('   ');
  await expect(button).toBeDisabled();
  await field.press('Enter');
  await expect(field).toHaveValue('   ');
  await field.fill('First line');
  await expect(button).toHaveCSS('transition-property', /opacity/);
  await field.press('Shift+Enter');
  await page.keyboard.insertText('Second line\nThird line');
  const text = 'First line\nSecond line\nThird line';

  await expect(field).toHaveValue(text);
  await expect(log.getByText('First line')).toHaveCount(0);

  await field.press('Enter');
  await expect(field).toHaveValue('');
  await expect(log.getByText(text)).toHaveCount(1);
  await field.fill(text);
  await button.dblclick();
  await expect(field).toBeFocused();
  await expect(log.getByText(text)).toHaveCount(2);
  await expect(log.getByRole('img', { name: 'Saved locally' })).toHaveCount(2);
  await expect(support.getByRole('textbox', { name: 'Message' })).toHaveValue(
    'Separate draft',
  );
  await expect(
    support.getByRole('log', { name: 'Messages' }).getByText(text),
  ).toHaveCount(0);
});

test('rejects one send, retains the draft and allows retry with the custom button', async ({
  page,
}) => {
  await page.goto('/');
  const { support } = conversations(page);
  const options = support.getByRole('button', { name: 'Send settings' });
  const field = support.getByRole('textbox', { name: 'Message' });
  const send = support.getByRole('button', { name: 'Send', exact: true });

  await field.fill('Reschedule my delivery');
  await options.click();
  const dialog = page.getByRole('dialog');

  await dialog.getByLabel('Disable input').check();
  await dialog.getByLabel('Reject next message').check();
  await dialog.getByRole('button', { name: 'Done' }).click();
  await expect(field).toBeDisabled();
  await expect(send).toBeDisabled();
  await options.click();
  await dialog.getByLabel('Disable input').uncheck();
  await page.keyboard.press('Escape');
  await field.press('Enter');
  await expect(field).toHaveValue('Reschedule my delivery');
  await expect(field).toHaveAccessibleDescription('Could not send. Try again.');
  const sent = support
    .getByRole('log', { name: 'Messages' })
    .getByText('Reschedule my delivery');

  await expect(sent).toHaveCount(0);
  await send.click();
  await expect(sent).toHaveCount(1);
  await expect(field).toHaveValue('');
  await expect(support.getByRole('alert')).toHaveCount(0);
});

test('an IME confirmation and a held Enter do not submit', async ({ page }) => {
  await page.goto('/');
  const { direct, mode } = conversations(page);

  await mode('Direct chat').click();
  const field = direct.getByRole('textbox', { name: 'Message' });

  await field.fill('Compose');
  await field.dispatchEvent('compositionstart');
  await field.dispatchEvent('keydown', { key: 'Enter', isComposing: true });
  await field.dispatchEvent('compositionend');
  await field.dispatchEvent('keydown', { key: 'Enter', repeat: true });
  await expect(field).toHaveValue('Compose');
  await expect(
    direct.getByRole('log', { name: 'Messages' }).getByText('Compose'),
  ).toHaveCount(0);
  await field.press('Enter');
  await expect(
    direct.getByRole('log', { name: 'Messages' }).getByText('Compose'),
  ).toHaveCount(1);
});

test('modes preserve both conversations and reset only the selected chat appearance', async ({
  page,
}) => {
  await page.goto('/');
  const { direct, support, mode } = conversations(page);

  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('heading', { name: 'Playground' })).toBeVisible();
  await expect(mode('Support')).toHaveAttribute('aria-pressed', 'true');
  await expect(support).toBeVisible();
  await expect(direct).toBeHidden();

  const supportField = support.getByRole('textbox', { name: 'Message' });
  const directField = direct.getByRole('textbox', { name: 'Message' });

  await supportField.fill('Delivery address');
  await supportField.press('Enter');
  await supportField.fill('Support draft');

  await mode('Direct chat').click();
  await expect(mode('Direct chat')).toHaveAttribute('aria-pressed', 'true');
  await expect(support).toBeHidden();
  await expect(direct).toBeVisible();
  await directField.fill('See you outside');
  await directField.press('Enter');
  await directField.fill('Direct draft');
  await direct.getByRole('button', { name: 'Pink' }).click();

  await mode('Compare').click();
  await expect(mode('Compare')).toHaveAttribute('aria-pressed', 'true');
  await expect(support).toBeVisible();
  await expect(direct).toBeVisible();

  const panel = support.locator('[data-rg-theme]');
  const order = support
    .locator('.rg-message')
    .filter({ hasText: 'Wave headphones' });
  const radius = support.getByRole('slider', { name: 'Bubble radius' });
  const timestamps = support.getByRole('switch', { name: 'Timestamps' });
  const receipts = support.getByRole('switch', { name: 'Read receipts' });
  const receipt = order.getByRole('img', { name: 'Read' });

  await support.getByRole('button', { name: 'Light' }).click();
  await support.getByRole('button', { name: 'Blue' }).click();
  await expect(panel).toHaveCSS('color-scheme', 'light');
  await expect(order).toHaveCSS('background-color', 'rgb(123, 170, 255)');
  await radius.press('End');
  await expect(radius).toHaveValue('24');
  await expect(order).toHaveCSS('border-top-left-radius', '24px');
  await timestamps.press('Space');
  await expect(order.locator('time')).toHaveCount(0);
  await expect(receipt).toBeVisible();
  await receipts.press('Space');
  await expect(receipt).toHaveCount(0);

  await support.getByRole('button', { name: 'Reset' }).click();
  await expect(panel).toHaveCSS('color-scheme', 'dark');
  await expect(order).toHaveCSS('background-color', 'rgb(206, 36, 53)');
  await expect(order).toHaveCSS('color', 'rgb(255, 255, 255)');
  await expect(radius).toHaveValue('8');
  await expect(order).toHaveCSS('border-top-left-radius', '8px');
  await expect(timestamps).toBeChecked();
  await expect(receipts).toBeChecked();
  await expect(order.locator('time')).toBeVisible();
  await expect(receipt).toBeVisible();

  await expect(direct.getByRole('button', { name: 'Pink' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(directField).toHaveValue('Direct draft');
  await expect(supportField).toHaveValue('Support draft');
  await expect(support.getByRole('log')).toContainText('Delivery address');
  await expect(direct.getByRole('log')).toContainText('See you outside');
});

test('custom content keeps its receipt and time when the other chat changes theme', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2026-03-15T12:24:00Z'));
  await page.goto('/');
  const { direct, support, mode } = conversations(page);

  await mode('Compare').click();
  const order = support
    .locator('.rg-message')
    .filter({ hasText: 'Wave headphones' });

  await expect(order.getByRole('img', { name: 'Read' })).toBeVisible();
  await expect(order.locator('time')).toHaveText('12:11');
  const panel = direct.locator('[data-rg-theme]');
  const outgoing = direct.locator('.rg-message_type_outgoing').first();

  await expect(panel).toHaveCSS('color-scheme', 'light');
  await expect(outgoing).toHaveCSS('background-color', 'rgb(123, 170, 255)');
  await direct.getByRole('button', { name: 'Pink' }).click();
  await expect(outgoing).toHaveCSS('background-color', 'rgb(255, 144, 203)');
  await direct.getByRole('button', { name: 'Dark' }).click();
  await expect(panel).toHaveCSS('color-scheme', 'dark');
  await expect(outgoing).toHaveCSS('background-color', 'rgb(255, 144, 203)');
  await expect(order).toHaveCSS('background-color', 'rgb(206, 36, 53)');
  await expect(order.getByRole('img', { name: 'Read' })).toBeVisible();
  await expect(order.locator('time')).toHaveText('12:11');
  await expect(page.locator('body')).toHaveCSS('--rg-accent', '');
});

test('preset accents pair readable text with the bubble and send button in both themes', async ({
  page,
}) => {
  await page.goto('/');
  const { support } = conversations(page);
  const bubble = support.locator('.rg-message_type_outgoing').first();
  const send = support.getByRole('button', { name: 'Send', exact: true });

  await support
    .getByRole('textbox', { name: 'Message', exact: true })
    .fill('Hello');
  const colors = support
    .getByRole('group', { name: 'Accent color' })
    .getByRole('button');

  await expect(colors).toHaveCount(7);

  for (const mode of ['Dark', 'Light']) {
    await support.getByRole('button', { name: mode, exact: true }).click();

    for (const color of await colors.all()) {
      await color.click();
      const { backgroundColor, foreground } = await bubble.evaluate((node) => {
        const style = getComputedStyle(node);

        return {
          backgroundColor: style.backgroundColor,
          foreground: style.color,
        };
      });

      await expect(color).toHaveCSS('background-color', backgroundColor);
      await expect(send).toHaveCSS('background-color', backgroundColor);
      await expect(send).toHaveCSS('color', foreground);
      const [dark, light] = [backgroundColor, foreground]
        .map(luminance)
        .sort((a, b) => a - b);

      expect((light + 0.05) / (dark + 0.05)).toBeGreaterThanOrEqual(4.5);
    }
  }
});

function luminance(rgb: string) {
  const [r, g, b] = rgb.match(/\d+/g)!.map((part) => {
    const channel = Number(part) / 255;

    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });

  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

test('320px fits both chats and keeps the editor visible after long messages', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 680 });
  await page.goto('/');
  const { direct, support, mode } = conversations(page);

  await mode('Compare').click();

  for (const chat of [direct, support]) {
    const field = chat.getByRole('textbox', { name: 'Message' });

    await field.click();
    await expect(field).toBeInViewport();
    await field.fill('https://example.test/' + 'A'.repeat(800));
    await field.press('Enter');
    const log = chat.getByRole('log', { name: 'Messages' });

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
  const trigger = page.getByRole('button', {
    name: 'View source',
    exact: true,
  });

  await trigger.click();
  const dialog = page.getByRole('dialog');

  await expect(dialog.locator('code')).toContainText(
    'export function Conversation',
  );
  await dialog
    .getByRole('combobox', { name: 'File' })
    .selectOption({ label: 'Demo.tsx' });
  await expect(dialog.locator('code')).toContainText('renderBody');
  await expect(dialog.locator('code .token-keyword').first()).toBeVisible();
  await dialog
    .getByRole('combobox', { name: 'File' })
    .selectOption({ label: 'playground.css' });
  await expect(dialog.locator('code .token-property').first()).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await trigger.click();
  await dialog.getByRole('button', { name: 'Close' }).click();
  await expect(trigger).toBeFocused();
});

test('custom CSS works by keyboard inside a host form without package styles', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Custom CSS example' }).click();
  await expect(page).toHaveURL(/unstyled\.html$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('heading', { name: 'Custom CSS' })).toBeVisible();
  await expect(page.getByRole('region')).toHaveCSS('--rg-surface', '');
  const field = page.getByRole('textbox', { name: 'Message' });
  const log = page.getByRole('log', { name: 'Messages' });
  const send = page.getByRole('button', { name: 'Send' });
  const host = page.getByRole('form', { name: 'Host form' });

  await host.evaluate((form) =>
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      form.dataset.submitted = 'true';
    }),
  );
  await log.focus();
  await page.keyboard.press('Tab');
  await expect(field).toBeFocused();
  await expect(field).toHaveCSS('outline-style', 'none');
  await expect(field).toHaveCSS('box-shadow', 'none');
  await field.fill('One');
  await field.press('Enter');
  await expect(log).toContainText('One');
  await field.fill('Two');
  await page.keyboard.press('Tab');
  await expect(send).toBeFocused();
  await expect(send).toHaveCSS('outline-style', 'solid');
  await page.keyboard.press('Enter');
  await expect(log).toContainText('Two');
  await expect(field).toBeFocused();
  await expect(host).not.toHaveAttribute('data-submitted', 'true');
});
