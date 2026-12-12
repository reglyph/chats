import { expect, test, type Page } from '@playwright/test';

const api = 'http://127.0.0.1:4192';
const events = /\/dialogs\/a\/events\?/;
const history = /\/dialogs\/a\/messages\?/;
const write = /\/dialogs\/a\/messages$/;

function chat(page: Page) {
  const field = page.getByRole('textbox', { name: 'Message', exact: true });
  const log = page.getByRole('log', { name: 'Messages' });
  return {
    log,
    rows: log.locator('[data-message-id]'),
    field,
    retry: page.getByRole('button', { name: 'Retry', exact: true }),
    async send(text: string) {
      await field.fill(text);
      await field.press('Enter');
      await expect(field).toHaveValue('');
    },
  };
}

function gate() {
  let open!: () => void;
  const wait = new Promise<void>((resolve) => {
    open = resolve;
  });
  return { wait, open };
}

// Hold the real server response after the snapshot or write has completed.
async function holdResponse(page: Page, url: RegExp) {
  const received = gate();
  const release = gate();
  await page.route(
    url,
    async (route) => {
      const response = await route.fetch();
      received.open();
      await release.wait;
      await route.fulfill({ response });
    },
    { times: 1 },
  );
  return { ready: received.wait, release: release.open };
}

async function pauseEvents(page: Page) {
  const resume = gate();
  await page.route(events, async (route) => {
    await resume.wait;
    await route.continue();
  });
  return resume.open;
}

async function checkCookieIsolation(page: Page) {
  const context = page.context();
  if (context.browser()?.browserType().name() === 'chromium') {
    const session = await context.newCDPSession(page);
    await session.send('Network.setCookieControls', {
      enableThirdPartyCookieRestriction: true,
      disableThirdPartyCookieMetadata: true,
      disableThirdPartyCookieHeuristics: true,
    });
  }
  // The page runs on localhost and the API on a separate site, 127.0.0.1.
  await context.addCookies([
    {
      name: 'host',
      value: 'local',
      url: 'http://localhost:4189',
      sameSite: 'Strict',
    },
  ]);
  const cookies: Promise<string | null>[] = [];
  page.on('request', (request) => {
    if (request.url().startsWith(api + '/')) {
      cookies.push(request.headerValue('cookie'));
    }
  });
  return async () => {
    expect(cookies.length).toBeGreaterThan(0);
    expect((await Promise.all(cookies)).filter(Boolean)).toEqual([]);
  };
}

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
      await visitor.field.fill('Keep this draft');
      await expect(visitor.retry).toHaveCSS('display', 'block');
      await expect(
        page.getByRole('button', { name: 'Send', exact: true }),
      ).toHaveCSS('background-color', 'rgb(255, 63, 66)');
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
