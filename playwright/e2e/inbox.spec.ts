import { expect, test, type Page } from '@playwright/test';
import { chat, write } from './chat';

function inbox(page: Page) {
  const list = page.getByRole('list', { name: 'Conversations' });
  return {
    ...chat(page),
    list,
    alex: list.getByRole('button', { name: /Alex Morgan/ }),
    guest: list.getByRole('button', { name: /Guest/ }),
    search: page.getByRole('searchbox', { name: 'Search conversations' }),
    back: page.getByRole('button', { name: 'Back', exact: true }),
  };
}

test('filtering and keyboard selection preserve the active draft and reading position', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/?view=http&identity=agent&room=inbox-' + browserName);
  const { rows, field, log, list, alex, guest, search } = inbox(page);
  await expect(rows).toHaveCount(30);
  await expect(alex).toHaveAttribute('aria-current', 'true');
  await field.fill('Keep this reply for Alex');
  await search.fill('gUeSt');
  await expect(guest).toBeVisible();
  await expect(alex).toHaveCount(0);
  await expect(field).toHaveValue('Keep this reply for Alex');
  await search.fill('No such contact');
  await expect(list.getByText('No matches')).toBeVisible();
  await page.getByRole('button', { name: 'Clear search' }).click();
  await expect(search).toBeFocused();
  await expect(alex).toHaveAttribute('aria-current', 'true');

  // Wait for the scroll handler to capture the anchor before switching.
  await log.evaluate(
    (node) =>
      new Promise<void>((resolve) => {
        node.addEventListener('scroll', () => resolve(), { once: true });
        node.scrollTop = 90;
      }),
  );
  await alex.press('ArrowDown');
  await expect(guest).toBeFocused();
  await expect(alex).toHaveAttribute('aria-current', 'true');
  await guest.press('Enter');
  await expect(guest).toHaveAttribute('aria-current', 'true');
  await expect(log).toHaveText('No messages yet');
  await expect(field).toHaveValue('');
  await field.fill('For the guest');
  await alex.click();
  await expect(rows).toHaveCount(30);
  await expect(field).toHaveValue('Keep this reply for Alex');
  await expect
    .poll(() => log.evaluate((node) => Math.abs(node.scrollTop - 90)))
    .toBeLessThanOrEqual(2);
});

test('an inactive guest preview stays unread until the agent opens the chat', async ({
  page,
  browser,
  browserName,
  baseURL,
}) => {
  const context = await browser.newContext({ baseURL });
  try {
    const peer = await context.newPage();
    const room = '/?view=http&room=unread-' + browserName;
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(room + '&identity=agent&format=alternate');
    const agent = inbox(page);
    await expect(agent.guest).toBeVisible();
    await peer.goto(room + '&identity=guest');
    const guest = chat(peer);
    await guest.send('Can I collect my parcel?');
    await expect(agent.guest).toContainText('Can I collect my parcel?');
    await expect(agent.guest).toHaveAccessibleName(/1 unread message/);
    await expect(agent.alex).toHaveAttribute('aria-current', 'true');
    await expect(agent.log).not.toContainText('Can I collect my parcel?');
    await expect(guest.rows.last()).not.toContainText('Seen');

    await agent.guest.click();
    await expect(agent.log).toContainText('Can I collect my parcel?');
    await expect(guest.rows.last()).toContainText('Seen');
    await expect(agent.guest).not.toHaveAccessibleName(/unread/);
    await expect(peer.getByRole('list', { name: 'Conversations' })).toHaveCount(
      0,
    );
  } finally {
    await context.close();
  }
});

test('at 320px Back restores focus to the selected card and keeps the filter', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/?view=http&identity=agent&room=narrow-' + browserName);
  const { back, log, field, list, alex, guest, search } = inbox(page);
  await expect(log).toContainText('Central Station');
  await expect(list).toBeHidden();
  await back.click();
  await expect(alex).toBeFocused();
  await expect(field).toBeHidden();
  expect(
    await list.evaluate((node) => node.scrollWidth - node.clientWidth),
  ).toBeLessThanOrEqual(1);
  await search.fill('gue');
  await guest.press('Enter');
  await expect(log).toHaveText('No messages yet');
  await expect(back).toBeFocused();
  await expect(list).toBeHidden();
  await back.press('Enter');
  await expect(guest).toBeFocused();
  await expect(guest).toHaveAttribute('aria-current', 'true');
  await expect(search).toHaveValue('gue');
  await expect(alex).toHaveCount(0);
  await search.press('Escape');
  await expect(search).toHaveValue('');
  await expect(alex).toBeVisible();
});

test('paused sessions load the inbox once and discard a revoked preview', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.goto('/?view=http&room=access-' + browserName);
  await page.getByLabel('Pause polling').check();
  await page.getByLabel('Identity').selectOption('agent');
  const agent = inbox(page);
  await expect(agent.alex).toBeVisible();
  await expect(agent.rows).toHaveCount(30);
  await page.route(
    write,
    (route) =>
      route.continue({
        headers: { ...route.request().headers(), 'x-demo-failure': 'dialog' },
      }),
    { times: 1 },
  );
  await agent.field.fill('Should not be saved');
  await agent.field.press('Enter');
  await expect(page.getByText('Conversation unavailable.')).toBeVisible();
  await expect(agent.alex).toHaveCount(0);
  await expect(agent.guest).toBeVisible();
  await agent.guest.click();
  await expect(agent.log).toHaveText('No messages yet');
});
