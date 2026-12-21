import { expect, test, type Page } from '@playwright/test';
import {
  anchor,
  api,
  chat,
  events,
  expectAnchor,
  holdResponse,
  write,
} from './chat';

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

test('Tab enters the inbox through search and skips the list and message rows', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  // The focus scenarios only read the seeded history. Reuse its room.
  await page.goto('/?view=http&identity=agent&room=focus-' + browserName);
  const { rows, field, log, list, alex, guest, search } = inbox(page);
  await expect(rows).toHaveCount(30);
  await expect(field).toBeEnabled();
  const older = log.getByRole('button', { name: 'Load older messages' });
  await expect(older).toBeVisible();
  await field.click();
  await page.keyboard.press('Tab');
  await expect(search).toBeFocused();
  const top = await log.evaluate((node) => node.scrollTop);
  await page.getByRole('button', { name: 'HTTP', exact: true }).press('Tab');
  await expect(search).toBeFocused();
  await expect(alex).toHaveAttribute('tabindex', '-1');
  await expect(guest).toHaveAttribute('tabindex', '-1');
  await search.press('ArrowDown');
  await expect(alex).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(guest).toBeFocused();
  await expect(alex).toHaveAttribute('aria-current', 'true');
  await page.keyboard.press('Escape');
  await expect(search).toBeFocused();
  await search.fill('gue');
  await search.press('Tab');
  await expect(older).toBeFocused();
  await expect(rows).toHaveCount(30);
  await expect.poll(() => log.evaluate((node) => node.scrollTop)).toBe(top);
  await expect(log).toHaveAttribute('tabindex', '-1');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Attach file' })).toBeFocused();
  await expect(log.locator(':focus')).toHaveCount(0);
  await expect(list.locator(':focus')).toHaveCount(0);
  await page.keyboard.press('Tab');
  await expect(field).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(search).not.toBeFocused();
  await expect(field).not.toBeFocused();
  await search.press('Enter');
  await expect(guest).toHaveAttribute('aria-current', 'true');
  await expect(log).toHaveText('No messages yet');
  await expect(search).toHaveValue('gue');
});

test('focus styles follow the entry method and replies have a keyboard path', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/?view=http&identity=agent&room=focus-' + browserName);
  const { field, rows, log, search } = inbox(page);
  await expect(rows).toHaveCount(30);
  await expect(field).toBeEnabled();
  for (const input of [search, field]) {
    const idle = await input.evaluate(
      (node) => getComputedStyle(node).borderBottomColor,
    );
    await input.click();
    await page.keyboard.type('draft');
    await expect(input).toHaveCSS('border-bottom-color', idle);
    await expect(input).toHaveCSS('box-shadow', 'none');
    await expect(input).toHaveCSS('outline-style', 'none');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Shift+Tab');
    await expect(input).toBeFocused();
    await expect(input).not.toHaveCSS('border-bottom-color', idle);
    await expect(input).toHaveCSS('border-top-color', idle);
    if (input === search) await search.press('Escape');
  }
  const replies = log.getByRole('button', { name: 'Reply', exact: true });
  const count = await replies.count();
  expect(count).toBeGreaterThan(1);
  expect(
    await replies.evaluateAll((nodes) =>
      nodes.every((node) => node.tabIndex === -1),
    ),
  ).toBe(true);
  await field.press('Alt+ArrowUp');
  await expect(replies.last()).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(replies.nth(count - 2)).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(field).toBeFocused();
  await expect(field).toHaveValue('draft');
  await field.press('Alt+ArrowUp');
  await page.keyboard.press('Enter');
  await expect(
    page.getByRole('button', { name: 'Cancel reply' }),
  ).toBeVisible();
  await expect(field).toBeFocused();
  await expect(field).toHaveValue('draft');
});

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

test('at 320px Back restores focus to search and keeps the filter', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/?view=http&identity=agent&room=narrow-' + browserName);
  const { back, log, field, list, alex, guest, search } = inbox(page);
  await expect(log).toContainText('Central Station');
  await expect(list).toBeHidden();
  await back.click();
  await expect(search).toBeFocused();
  await expect(field).toBeHidden();
  expect(
    await list.evaluate((node) => node.scrollWidth - node.clientWidth),
  ).toBeLessThanOrEqual(1);
  await search.fill('gue');
  await search.press('Enter');
  await expect(log).toHaveText('No messages yet');
  await expect(back).toBeFocused();
  await expect(list).toBeHidden();
  await back.press('Enter');
  await expect(search).toBeFocused();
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

  // The list can observe session expiry before a conversation poll does.
  await agent.field.fill('Discard on sign out');
  await page.route(
    /\/dialogs$/,
    (route) =>
      route.continue({
        headers: { ...route.request().headers(), 'x-demo-failure': 'session' },
      }),
    { times: 1 },
  );
  await page.getByLabel('Pause polling').uncheck();
  await expect(page.getByText('Session expired.')).toBeVisible();
  await expect(agent.list).toHaveCount(0);
  await expect(agent.field).toHaveValue('');
  await expect(agent.field).toBeDisabled();
  await page.getByRole('button', { name: 'Reconnect' }).click();
  await expect(agent.alex).toBeVisible();
  await agent.guest.click();
  await expect(agent.field).toBeEnabled();
  await expect(agent.field).toHaveValue('');
});

test('a late send rejection and retry stay with the quoted reply across switches', async ({
  page,
  browserName,
}, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(
    `/?view=http&identity=agent&format=alternate&room=send-${browserName}-${testInfo.repeatEachIndex}`,
  );
  const { alex, guest, rows, field, log, send } = inbox(page);
  await expect(rows).toHaveCount(30);
  await page.getByLabel('Pause polling').check();
  await rows.last().getByRole('button', { name: 'Reply' }).click();
  await page.getByLabel('Next send').selectOption('reject');
  const rejected = await holdResponse(page, write);
  await send('Answer for Alex');
  await rejected.ready;
  await expect(rows.last()).toContainText('Sending');
  await field.fill('New note for Alex');
  await guest.click();
  await expect(log).toHaveText('No messages yet');
  await field.fill('Guest only');
  const failure = page.waitForResponse(write);
  rejected.release();
  expect((await failure).status()).toBe(503);
  await expect(log).toHaveText('No messages yet');
  await expect(field).toHaveValue('Guest only');
  await alex.click();
  const answer = rows.filter({ hasText: 'Answer for Alex' });
  await expect(answer).toContainText('Send failed');
  await expect(answer).toContainText('Central Station');
  const accepted = await holdResponse(page, write);
  await answer.getByRole('button', { name: 'Retry' }).click();
  await accepted.ready;
  await guest.click();
  await expect(field).toHaveValue('Guest only');
  await expect(log).toHaveText('No messages yet');
  await alex.click();
  await expect(answer).toContainText('Sending');
  accepted.release();
  await expect(answer).toContainText('Sent');
  await expect(answer).toHaveCount(1);
  await expect(answer).toContainText('Central Station');
  await expect(field).toHaveValue('New note for Alex');
  await guest.click();
  await expect(log).toHaveText('No messages yet');
  await expect(field).toHaveValue('Guest only');
});

test('a background event and older page restore the reading anchor and unread shortcut', async ({
  page,
  browserName,
  request,
}, testInfo) => {
  const widgetId = `reading-${browserName}-${testInfo.repeatEachIndex}`;
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/?view=http&identity=agent&room=' + widgetId);
  const { alex, guest, rows, log, field } = inbox(page);
  await expect(rows).toHaveCount(30);
  const pause = page.getByLabel('Pause polling');
  await pause.check();
  const older = await holdResponse(page, /\/dialogs\/a\/messages\?.*before=/);
  await log.evaluate((node) => {
    node.scrollTop = 0;
  });
  await older.ready;
  await log.evaluate(
    (node) =>
      new Promise<void>((done) => {
        node.addEventListener('scroll', () => done(), { once: true });
        node.scrollTop = 218;
      }),
  );
  const reading = await anchor(log);
  const session = await request.post(api + '/session', {
    headers: { authorization: 'Bearer demo-visitor' },
    data: { widgetId },
  });
  const headers = { authorization: 'Bearer ' + (await session.json()).token };
  const arrival = await request.post(api + '/dialogs/a/messages', {
    headers,
    data: { clientId: 'incoming', text: 'Pickup changed' },
  });
  expect(arrival.ok()).toBe(true);
  const incoming = await holdResponse(page, events);
  await pause.uncheck();
  await incoming.ready;
  await guest.click();
  await expect(log).toHaveText('No messages yet');
  await field.fill('Only for Guest');
  await expect(alex).toHaveAccessibleName(/1 unread message/);
  const delivered = page.waitForResponse(events);
  const loaded = page.waitForResponse(/\/dialogs\/a\/messages\?.*before=/);
  incoming.release();
  older.release();
  await Promise.all(
    [delivered, loaded].map(async (response) => (await response).finished()),
  );
  await expect(log).toHaveText('No messages yet');
  await expect(field).toHaveValue('Only for Guest');
  await alex.click();
  await expect(rows).toHaveCount(61);
  await expect(rows.last()).toContainText('Pickup changed');
  await expectAnchor(log, reading);
  await expect(alex).toHaveAccessibleName(/1 unread message/);
  const jump = page.getByRole('button', { name: 'New messages' });
  await expect(jump).toBeVisible();
  await jump.click();
  await expect(alex).not.toHaveAccessibleName(/unread/);
  await guest.click();
  await expect(field).toHaveValue('Only for Guest');
  await expect(log).toHaveText('No messages yet');
});

test('Back focuses search when a wide filter hides the active card on resize', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/?view=http&identity=agent&room=focus-' + browserName);
  const { search, alex, back, field } = inbox(page);
  await expect(alex).toHaveAttribute('aria-current', 'true');
  await search.fill('Guest');
  await field.fill('Preserved at 320px');
  await page.setViewportSize({ width: 320, height: 740 });
  await back.click();
  await expect(search).toBeFocused();
  await expect(search).toHaveValue('Guest');
  await search.press('Escape');
  await alex.press('Enter');
  await expect(back).toBeFocused();
  await expect(field).toHaveValue('Preserved at 320px');
});
