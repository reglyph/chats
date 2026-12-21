import { expect, test } from '@playwright/test';
import { api, chat } from '../e2e/chat';

test('one classic script is idle until the first open and runs under a nonce policy', async ({
  page,
  browserName,
}) => {
  const unexpected: string[] = [];
  const requests: string[] = [];
  page.on('pageerror', (error) => unexpected.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') unexpected.push(message.text());
  });
  page.on('request', (request) =>
    requests.push(new URL(request.url()).pathname),
  );
  await page.goto('/plain-html/?room=tag-' + browserName);
  const launcher = page.locator('[part=launcher]');
  await expect(launcher).toHaveAttribute('aria-expanded', 'false');
  expect(requests).toEqual(['/plain-html/', '/widget.js']);
  expect(
    await page.evaluate(() => 'React' in window || 'ReactDOM' in window),
  ).toBe(false);
  const session = page.waitForRequest(api + '/support/session');
  await launcher.click();
  expect(await (await session).headerValue('authorization')).toBeNull();
  const panel = page.getByRole('dialog', { name: 'Support chat' });
  await expect(panel).toBeFocused();
  await expect(chat(page).rows).toHaveCount(30);
  await chat(page).field.fill('Unsent question');
  await page.keyboard.press('Escape');
  await expect(launcher).toBeFocused();
  await expect(launcher).toHaveAttribute('aria-expanded', 'false');
  await launcher.click();
  await expect(chat(page).field).toHaveValue('Unsent question');
  expect(requests.filter((path) => path === '/support/session')).toHaveLength(
    1,
  );
  expect(unexpected).toEqual([]);
});

test('host React, duplicate scripts, independent themes and focus survive mount and destroy', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?view=http&identity=visitor');
  const outside = page
    .locator('.exchange')
    .getByRole('textbox', { name: 'Message', exact: true });
  await outside.fill('Host React draft');
  await page.addStyleTag({
    content: `
    button { color: red !important; background: black !important }
    [data-rg-widget="first"] { --rg-accent: #345678 }
    [data-rg-widget="first"]::part(send) { border-radius: 6px }
  `,
  });
  const insert = (id: string) =>
    page.evaluate(
      ({ id, api }) =>
        new Promise<void>((resolve, reject) => {
          const script = document.createElement('script');
          script.src = '/widget.js';
          script.dataset.widgetId = id;
          script.dataset.api = api + '/support';
          script.onload = () => resolve();
          script.onerror = () => reject(new Error('Load failed'));
          document.head.append(script);
        }),
      { id, api },
    );
  await insert('first');
  await insert('second');
  await insert('first');
  const first = page.locator('[data-rg-widget="first"]');
  const second = page.locator('[data-rg-widget="second"]');
  await expect(first).toHaveCount(1);
  await expect(page.locator('.exchange button').first()).toHaveCSS(
    'background-color',
    'rgb(0, 0, 0)',
  );
  await expect(first.locator('[part=launcher]')).toHaveCSS(
    'background-color',
    'rgb(52, 86, 120)',
  );
  await expect(second.locator('[part=launcher]')).toHaveCSS(
    'background-color',
    'rgb(55, 85, 207)',
  );
  await page.evaluate(() => window.ReglyphChats!.get('first')!.open());
  const draft = first.locator('[part=input]');
  await draft.fill('Private draft');
  await second.locator('[part=launcher]').click();
  await expect(second.locator('[part=panel]')).toBeFocused();
  await expect(first.locator('[part=send]')).toHaveCSS('border-radius', '6px');
  await expect(second.locator('[part=send]')).not.toHaveCSS(
    'border-radius',
    '6px',
  );
  await expect(first.locator('[part=message]').first()).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(second.locator('[part=panel]')).toBeHidden();
  await expect(first.locator('[part=panel]')).toBeVisible();
  await page.evaluate(() =>
    window.ReglyphChats!.get('first')!.update({
      theme: 'dark',
      locale: 'de-DE',
      labels: { heading: 'Help', send: 'Submit' },
    }),
  );
  await expect(first).toHaveAttribute('data-rg-theme', 'dark');
  await expect(first.locator('[part=header]')).toHaveText('Help');
  await expect(first.locator('[part=send]')).toHaveAccessibleName('Submit');
  await expect(draft).toHaveValue('Private draft');
  await outside.focus();
  await page.evaluate(() => window.ReglyphChats!.get('first')!.close());
  await expect(outside).toBeFocused();
  await page.evaluate(() => {
    const handle = window.ReglyphChats!.get('first')!;
    handle.destroy();
    handle.destroy();
    handle.open();
    window.ReglyphChats!.get('second')!.destroy();
  });
  await expect(page.locator('[data-rg-widget]')).toHaveCount(0);
  expect(
    await page.evaluate(() => window.ReglyphChats!.get('first')),
  ).toBeUndefined();
  await insert('first');
  await expect(first.locator('[part=launcher]')).toHaveAttribute(
    'aria-expanded',
    'false',
  );
  await expect(outside).toHaveValue('Host React draft');
  await outside.fill('Still editable');
  await expect(outside).toHaveValue('Still editable');
  expect(errors).toEqual([]);
});

test('an origin outside the API allowlist receives a recoverable error', async ({
  page,
}) => {
  await page.goto('http://127.0.0.1:4189/plain-html/');
  await page.getByRole('button', { name: 'Open support' }).click();
  await expect(page.getByRole('alert')).toHaveText(
    'Could not connect to support.',
  );
  await expect(chat(page).retry).toBeVisible();
  await expect(chat(page).field).toBeDisabled();
  await page.getByRole('button', { name: 'Close support' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
});
