import {
  expect,
  type Locator,
  type Page,
  type Request,
} from '@playwright/test';

export const api = 'http://127.0.0.1:4192';
export const events = /\/dialogs\/a\/events\?/;
export const history = /\/dialogs\/a\/messages\?/;
export const write = /\/dialogs\/a\/messages$/;

export function chat(page: Page) {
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

export function gate() {
  let open!: () => void;
  const wait = new Promise<void>((resolve) => {
    open = resolve;
  });
  return { wait, open };
}

// Hold the real server response after the snapshot or write has completed.
export async function holdResponse(page: Page, url: RegExp) {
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

export async function pauseEvents(page: Page) {
  const resume = gate();
  await page.route(events, async (route) => {
    await resume.wait;
    await route.continue();
  });
  return resume.open;
}

export async function checkCookieIsolation(page: Page) {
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
  const collect = (request: Request) => {
    if (request.url().startsWith(api + '/')) {
      cookies.push(request.headerValue('cookie'));
    }
  };
  page.on('request', collect);
  return async () => {
    // Stop taking samples before awaiting the last headers and closing the context.
    page.off('request', collect);
    expect(cookies.length).toBeGreaterThan(0);
    expect((await Promise.all(cookies)).filter(Boolean)).toEqual([]);
  };
}

export function anchor(log: Locator) {
  return log.evaluate((node) => {
    const top = node.getBoundingClientRect().top;
    const row = Array.from(
      node.querySelectorAll<HTMLElement>('[data-message-id]'),
    ).find((element) => element.getBoundingClientRect().bottom > top)!;
    return {
      id: row.dataset.messageId,
      offset: row.getBoundingClientRect().top - top,
    };
  });
}

export async function expectAnchor(
  log: Locator,
  expected: Awaited<ReturnType<typeof anchor>>,
) {
  await expect
    .poll(async () => {
      const current = await anchor(log);
      return current.id === expected.id
        ? Math.abs(current.offset - expected.offset)
        : Infinity;
    })
    .toBeLessThanOrEqual(2);
}
