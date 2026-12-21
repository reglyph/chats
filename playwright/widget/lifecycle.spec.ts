import { expect, test } from '@playwright/test';
import type { SupportAdapter } from '@reglyph/chats';
import { chat } from '../e2e/chat';

test('20 SPA cycles abort pending work, release timers and ignore stale results after sign-in', async ({
  page,
}) => {
  await page.goto('/plain-html/');
  const result = await page.evaluate(async () => {
    const registry = window.ReglyphChats!;
    const widgetId = 'store';
    registry.get(widgetId)!.destroy();

    const intervals = new Set<number>();
    const listeners = new Set<EventListenerOrEventListenerObject>();
    const timers: Window = window;
    const events: EventTarget = document;
    const start = timers.setInterval.bind(window);
    const stop = timers.clearInterval.bind(window);
    timers.setInterval = (callback, delay, ...args) => {
      const id = start(callback, delay, ...args);
      intervals.add(id);
      return id;
    };
    timers.clearInterval = (id) => {
      if (id !== undefined) intervals.delete(id);
      stop(id);
    };
    const add = events.addEventListener.bind(document);
    const remove = events.removeEventListener.bind(document);
    events.addEventListener = (name, handler, options) => {
      if (handler && name === 'visibilitychange') listeners.add(handler);
      add(name, handler, options);
    };
    events.removeEventListener = (name, handler, options) => {
      if (handler && name === 'visibilitychange') listeners.delete(handler);
      remove(name, handler, options);
    };
    const frame = () => new Promise(requestAnimationFrame);
    const signals: AbortSignal[] = [];
    let disposed = 0;
    let finish!: () => void;
    const delayed = new Promise<void>((resolve) => {
      finish = resolve;
    });
    const adapter: SupportAdapter = {
      idempotentSend: false,
      async openSession({ signal }) {
        signals.push(signal);
        return { viewerId: 'old', dialogId: 'a' };
      },
      async history() {
        return { items: [], before: null, after: '0' };
      },
      async changes({ signal }) {
        signals.push(signal);
        await delayed;
        return {
          after: '1',
          items: [
            {
              id: 'm',
              seq: 1,
              version: 1,
              senderId: 'agent',
              body: 'Old private reply',
              createdAt: new Date().toISOString(),
            },
          ],
        };
      },
      async send() {
        throw new Error('Unexpected send');
      },
      dispose() {
        disposed++;
      },
    };

    for (let i = 0; i < 20; i++) {
      const handle = registry.mount({ widgetId, adapter });
      if (registry.mount({ widgetId, adapter }) !== handle)
        throw new Error('Duplicate root');
      handle.open();
      handle.open();
      while (signals.length < 2 * (i + 1)) await frame();
      if (!intervals.size || !listeners.size)
        throw new Error('No live subscription');
      handle.close();
      handle.destroy();
      handle.destroy();
      if (
        document.querySelector('[data-rg-widget]') ||
        registry.get(widgetId) ||
        intervals.size ||
        listeners.size
      )
        throw new Error('Instance leaked');
    }
    const clean = signals.every((signal) => signal.aborted);
    const resumed = registry.mount({
      widgetId,
      adapter: {
        ...adapter,
        async openSession() {
          return { viewerId: 'next', dialogId: 'b' };
        },
        async changes() {
          return { items: [], after: '0' };
        },
      },
    });
    resumed.open();
    await frame();
    finish();
    await frame();
    return { clean, disposed, signals: signals.length };
  });
  expect(result).toEqual({ clean: true, disposed: 20, signals: 40 });
  await expect(page.getByText('No messages yet')).toBeVisible();
  await expect(chat(page).rows).toHaveCount(0);
  await expect(page.locator('input[type=file]')).toHaveCount(0);
  await expect(chat(page).field).toHaveValue('');
});

test('file denial keeps the draft, session revocation clears it and a dialog denial stays local', async ({
  page,
  browserName,
}) => {
  const room = 'expiry-' + browserName;
  await page.goto('/plain-html/?room=' + room);
  await page.locator('[part=launcher]').click();
  const visitor = chat(page);
  await page.route(/\/attachments\/[^/]+$/, (route) =>
    route.continue({
      headers: { ...route.request().headers(), 'x-demo-failure': 'resource' },
    }),
  );
  await page.locator('input[type=file]').setInputFiles({
    name: 'sample.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('Hello'),
  });
  await expect(page.getByText('Ready to send')).toBeVisible();
  await visitor.send('Sample file');
  await visitor.field.fill('Keep until expiry');
  await expect(visitor.log.getByText('File unavailable')).toBeVisible();
  await expect(
    visitor.log.getByRole('link', { name: 'Open sample.txt' }),
  ).toHaveCount(0);
  await expect(visitor.field).toHaveValue('Keep until expiry');
  await visitor.rows.last().getByRole('button', { name: 'Reply' }).click();

  const failNext = (scope: string) =>
    page.route(
      /\/support\/dialogs\/a\/events\?/,
      (route) =>
        route.continue({
          headers: { ...route.request().headers(), 'x-demo-failure': scope },
        }),
      { times: 1 },
    );
  await failNext('session');
  await expect(page.getByRole('alert')).toHaveText('Session expired.');
  await expect(visitor.field).toHaveValue('');
  await expect(visitor.field).toBeDisabled();
  await expect(visitor.rows).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Cancel reply' })).toHaveCount(
    0,
  );
  await page.getByRole('button', { name: 'Reconnect' }).click();
  await expect(visitor.log).toContainText('Sample file');
  await expect(visitor.field).toHaveValue('');
  await failNext('dialog');
  await expect(page.getByRole('alert')).toHaveText('Conversation unavailable.');
  await expect(visitor.rows).toHaveCount(0);
  await expect(visitor.field).toBeDisabled();
});

test('same ID after logout cannot inherit a pending upload, quote or draft', async ({
  page,
}) => {
  await page.goto('/plain-html/');
  await page.evaluate(() => {
    const registry = window.ReglyphChats!;
    registry.get('store')!.destroy();
    const adapter: SupportAdapter = {
      idempotentSend: true,
      async openSession() {
        return {
          viewerId: 'old',
          dialogId: 'a',
          filePolicy: { accept: ['image/png'], maxBytes: 1024 },
        };
      },
      async history() {
        return {
          items: [
            {
              id: 'one',
              seq: 1,
              version: 1,
              senderId: 'agent',
              body: '<b>Private</b>',
              createdAt: new Date().toISOString(),
              attachment: {
                id: 'f',
                name: 'blocked.png',
                size: 2,
                kind: 'image',
                url: 'javascript:alert(1)',
              },
            },
          ],
          before: null,
          after: '1',
        };
      },
      async changes() {
        return { items: [], after: '1' };
      },
      async send() {
        throw new Error('Unexpected send');
      },
      upload(_file, { signal }) {
        return new Promise((_resolve, reject) => {
          signal.addEventListener('abort', () => {
            document.body.dataset.aborted = 'true';
            reject(new Error('Cancelled'));
          });
        });
      },
    };
    registry.mount({ widgetId: 'store', adapter }).open();
  });
  const visitor = chat(page);
  await expect(visitor.log.getByText('<b>Private</b>')).toBeVisible();
  await expect(visitor.log.locator('b, a, img')).toHaveCount(0);
  await visitor.log.getByRole('button', { name: 'Reply' }).click();
  await visitor.field.fill('Old draft');
  await page.locator('input[type=file]').setInputFiles({
    name: 'private.png',
    mimeType: 'image/png',
    buffer: Buffer.from('example'),
  });
  await expect(page.getByText('Uploading…')).toBeVisible();
  await page.evaluate(() => {
    const registry = window.ReglyphChats!;
    registry.get('store')!.destroy();
    registry
      .mount({ widgetId: 'store', api: 'http://127.0.0.1:4192/support' })
      .open();
  });
  await expect(page.locator('body')).toHaveAttribute('data-aborted', 'true');
  await expect(visitor.rows).toHaveCount(30);
  await expect(visitor.field).toHaveValue('');
  await expect(page.getByRole('button', { name: 'Cancel reply' })).toHaveCount(
    0,
  );
  await expect(page.getByText('private.png')).toHaveCount(0);
  await expect(page.getByText('<b>Private</b>')).toHaveCount(0);
});
