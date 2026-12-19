import { expect, test } from '@playwright/test';
import {
  api,
  chat,
  checkCookieIsolation,
  events,
  history,
  holdResponse,
  pauseEvents,
  write,
} from './chat';

for (const format of ['standard', 'alternate']) {
  test(`${format} clients exchange messages across the snapshot gap and a lost acknowledgment`, async ({
    page,
    browser,
    browserName,
    baseURL,
  }) => {
    const url = `/?view=http&format=${format}&room=${browserName}-${format}`;
    const context = await browser.newContext({ baseURL });
    const agentPage = await context.newPage();
    const visitor = chat(page);
    const agent = chat(agentPage);
    const checkVisitor = await checkCookieIsolation(page);
    const checkAgent = await checkCookieIsolation(agentPage);
    const snapshot = await holdResponse(agentPage, history);
    const resume = await pauseEvents(page);
    try {
      await page.goto(url + '&identity=visitor');
      await expect(visitor.rows).toHaveCount(30);
      await agentPage.goto(url + '&identity=agent');
      await snapshot.ready;
      await expect(agentPage.getByText('Loading messages')).toBeVisible();

      // Do not let a confirming event race ahead of the explicit retry.
      const question = '<b>Is my order ready?</b>';
      await page.getByLabel('Next send').selectOption('drop');
      await visitor.send(question);
      await expect(visitor.retry).toBeVisible();
      await expect(visitor.rows.last()).toContainText('Confirmation pending');
      await expect(visitor.rows.last()).not.toContainText('Send failed');
      await visitor.field.fill('Keep this draft');
      await expect(visitor.retry).toHaveCSS('display', 'block');
      await expect(
        page.getByRole('button', { name: 'Send', exact: true }),
      ).toHaveCSS('background-color', 'rgb(206, 36, 53)');
      const retry = page.waitForResponse(
        (response) =>
          write.test(response.url()) && response.request().method() === 'POST',
      );
      await visitor.retry.click();
      expect((await retry).ok()).toBe(true);
      await expect(visitor.retry).toHaveCount(0);
      resume();
      snapshot.release();

      await expect(agent.log.getByText(question, { exact: true })).toHaveCount(
        1,
      );
      await expect(
        visitor.log.getByText(question, { exact: true }),
      ).toHaveCount(1);
      await expect(visitor.rows.filter({ hasText: question })).toContainText(
        'Seen',
      );
      const answer = 'Your order is waiting for you';
      await agent.send(answer);
      await agent.send(answer);
      await expect(visitor.log.getByText(answer)).toHaveCount(2);
      await expect(visitor.field).toHaveValue('Keep this draft');
      await agentPage.reload();
      await expect(agent.log.getByText(question)).toHaveCount(1);
      await expect(agent.log.getByText(answer)).toHaveCount(2);
      await checkVisitor();
      await checkAgent();
    } finally {
      resume();
      snapshot.release();
      await context.close();
    }
  });
}

test('a history check resolves an uncertain write without an unsafe retry', async ({
  page,
  browserName,
}) => {
  const visitor = chat(page);
  const resume = await pauseEvents(page);
  let writes = 0;
  page.on('request', (request) => {
    if (write.test(request.url()) && request.method() === 'POST') writes++;
  });
  await page.goto(`/?view=http&identity=visitor&room=${browserName}-unknown`);
  await page.getByLabel('Idempotent sends').uncheck();
  await expect(visitor.rows).toHaveCount(30);
  await page.getByLabel('Next send').selectOption('drop');
  await visitor.send('Please reserve one');
  await visitor.field.fill('Next question');
  const pending = page.getByText('Confirmation pending', { exact: true });
  await expect(pending).toBeVisible();
  await expect(visitor.retry).toHaveCount(0);
  await page.getByRole('button', { name: 'Check history' }).click();
  await expect(pending).toHaveCount(0);
  await expect(visitor.field).toHaveValue('Next question');
  await expect(visitor.log.getByText('Please reserve one')).toHaveCount(1);
  expect(writes).toBe(1);
  const session = await page.request.post(api + '/session', {
    headers: { Authorization: 'Bearer demo-agent' },
    data: { widgetId: browserName + '-unknown' },
  });
  const { token } = await session.json();
  const saved = await page.request.get(api + '/dialogs/a/messages?limit=100', {
    headers: { Authorization: 'Bearer ' + token },
  });
  expect((await saved.json()).items).toHaveLength(91);
  resume();
});

test('initial history failure offers a retry and an old send cannot enter a new session', async ({
  page,
  browserName,
}) => {
  const visitor = chat(page);
  await page.route(history, (route) => route.abort(), { times: 1 });
  const resume = await pauseEvents(page);
  await page.goto(`/?view=http&identity=visitor&room=${browserName}-switch`);
  await expect(page.getByText('Could not load messages.')).toBeVisible();
  await visitor.retry.click();
  await expect(visitor.rows).toHaveCount(30);
  const pending = await holdResponse(page, write);
  await visitor.send('Previous conversation');
  await pending.ready;
  await visitor.field.fill('Previous draft');
  await page.getByLabel('Identity').selectOption('guest');
  await expect(page.getByText('No messages yet')).toBeVisible();
  const nextPoll = page.waitForResponse(/\/dialogs\/b\/events\?/);
  pending.release();
  resume();
  await nextPoll;
  await expect(visitor.rows).toHaveCount(0);
  await expect(visitor.field).toHaveValue('');
});

for (const scope of ['session', 'dialog']) {
  test(`${scope} revocation clears the active conversation`, async ({
    page,
    browserName,
  }) => {
    const visitor = chat(page);
    await page.goto(
      `/?view=http&identity=visitor&room=${browserName}-${scope}`,
    );
    await expect(visitor.rows).toHaveCount(30);
    await visitor.field.fill('Private draft');
    await page.route(
      events,
      (route) =>
        route.continue({
          headers: { ...route.request().headers(), 'x-demo-failure': scope },
        }),
      { times: 1 },
    );
    const reason =
      scope === 'session' ? 'Session expired.' : 'Conversation unavailable.';
    await expect(page.getByText(reason)).toBeVisible();
    await expect(visitor.rows).toHaveCount(0);
    expect(
      await visitor.field.evaluateAll((fields: HTMLTextAreaElement[]) =>
        fields.map((field) => field.value),
      ),
    ).not.toContain('Private draft');
    if (scope === 'session') {
      await page.getByRole('button', { name: 'Reconnect' }).click();
      await expect(visitor.rows).toHaveCount(30);
      await expect(visitor.field).toHaveValue('');
    }
  });
}
