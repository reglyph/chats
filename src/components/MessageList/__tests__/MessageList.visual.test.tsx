import { expect, test } from '@playwright/experimental-ct-react';
import { MessageList } from '../index';

for (const virtualize of [false, true]) {
  test(`manual history load focuses the log and shows the new page (virtualize = ${virtualize})`, async ({
    mount,
    page,
  }) => {
    const rows = Array.from({ length: 140 }, (_, i) => ({
      id: String(i),
      type: 'incoming' as const,
      text: 'History row ' + i,
      createdAt: '2026-03-04T20:30:00Z',
    }));
    let requests = 0;
    const view = (messages: typeof rows, loadingOlder = false) => (
      <MessageList
        virtualize={virtualize}
        messages={messages}
        hasOlder
        loadingOlder={loadingOlder}
        onLoadOlder={() => {
          requests++;
        }}
        style={{ width: 320, height: 320 }}
      />
    );
    const initial = rows.slice(10);
    const component = await mount(view(initial));
    const log = page.getByRole('log');

    await expect(log.locator('[data-message-id="139"]')).toBeInViewport();
    const older = log.getByRole('button', { name: 'Load older messages' });

    await older.focus();
    await older.press('Enter');
    await expect.poll(() => requests).toBe(1);
    await component.update(view(initial, true));
    await expect(log).toBeFocused();
    await component.update(view(rows));
    await expect(log.locator('[data-message-id="0"]')).toBeInViewport();
    await expect(log).toBeFocused();
    await page.keyboard.press('PageDown');
    await expect
      .poll(() => log.evaluate((node) => node.scrollTop))
      .toBeGreaterThan(0);
    expect(requests).toBe(1);
    await expect(
      page.getByRole('button', { name: 'New messages' }),
    ).toHaveCount(0);
  });

  test(`simultaneous older and incoming messages keep the unread shortcut (virtualize = ${virtualize})`, async ({
    mount,
    page,
  }) => {
    const rows = Array.from({ length: virtualize ? 192 : 34 }, (_, index) => ({
      id: String(index),
      type: 'incoming' as const,
      text: 'Row ' + index,
      createdAt: '2026-03-04T20:30:00Z',
    }));
    let unread = false;
    const view = (messages: typeof rows, loadingOlder = false) => (
      <MessageList
        virtualize={virtualize}
        messages={messages}
        hasOlder
        onLoadOlder={() => {}}
        loadingOlder={loadingOlder}
        onAnchorChange={(anchor) => {
          unread = !!anchor?.hasNewMessages;
        }}
        style={{ width: 320, height: 320 }}
      />
    );
    const initial = rows.slice(32);
    const component = await mount(view(initial));
    const log = page.getByRole('log');

    await expect(
      log.getByText(initial[initial.length - 1].text, { exact: true }),
    ).toBeInViewport();
    await log
      .getByRole('button', { name: 'Load older messages' })
      .press('Enter');
    await component.update(view(initial, true));
    await component.update(
      view([...rows, { ...rows[0], id: 'new', text: 'New arrival' }]),
    );
    await expect(log.getByText('Row 0', { exact: true })).toBeInViewport();
    const jump = page.getByRole('button', { name: 'New messages' });

    await expect(jump).toBeVisible();
    await expect.poll(() => unread).toBe(true);
    await jump.click();
    await expect(
      log.getByText('New arrival', { exact: true }),
    ).toBeInViewport();
    await expect.poll(() => unread).toBe(false);
  });
}

test('windowed history handles scrollbar jumps, focus, prepend and append', async ({
  mount,
  page,
}) => {
  const messages = Array.from({ length: 1024 }, (_, i) => ({
    id: String(i),
    createdAt: '2026-03-04T20:30:00Z',
    type: 'incoming' as const,
    text: 'Message ' + i + ' ' + 'content '.repeat(i % 9),
  }));
  const view = (rows: typeof messages) => (
    <MessageList
      virtualize
      messages={rows}
      style={{ width: 320, height: 400 }}
      onReply={() => {}}
      messageAnimation={false}
    />
  );
  const component = await mount(view(messages));
  const log = page.getByRole('log');
  const row = (id: number) => log.locator('[data-message-id="' + id + '"]');

  await expect(row(1023)).toBeInViewport();
  await expect(row(0)).toHaveCount(0);
  await log.evaluate((el) => {
    el.scrollTop = el.scrollHeight / 2;
  });
  await expect
    .poll(() =>
      log.evaluate((el) => {
        const { top, bottom } = el.getBoundingClientRect();

        return Array.from(el.querySelectorAll('[data-message-id]')).some(
          (node) => {
            const box = node.getBoundingClientRect();

            return box.bottom > top && box.top < bottom;
          },
        );
      }),
    )
    .toBe(true);
  await log.evaluate((el) => {
    el.scrollTop = 0;
  });
  await expect(row(0)).toBeInViewport();
  const reply = row(0).getByRole('button', { name: 'Reply' });

  await reply.focus();
  const older = Array.from({ length: 17 }, (_, i) => ({
    ...messages[i],
    id: 'older' + i,
  }));

  await component.update(view([...older, ...messages]));
  await expect(row(0)).toBeInViewport();
  await expect(reply).toBeFocused();
  await log.evaluate((el) => {
    el.scrollTop = el.scrollHeight;
  });
  await expect(row(1023)).toBeInViewport();
  await expect(reply).toBeFocused();
  await log.focus();
  await expect(row(0)).toHaveCount(0);
  await component.update(
    view([...older, ...messages, { ...messages[0], id: '1024' }]),
  );
  await expect(row(1024)).toBeInViewport();
  expect(await log.locator('[data-message-id]').count()).toBeLessThan(200);
});

test('windowed history restores a saved anchor away from the latest page', async ({
  mount,
  page,
}) => {
  const messages = Array.from({ length: 500 }, (_, i) => ({
    id: String(i),
    createdAt: '2026-03-04T20:30:00Z',
    text: 'Hi',
    type: i % 2 ? ('incoming' as const) : ('outgoing' as const),
  }));

  await mount(
    <MessageList
      virtualize
      messages={messages}
      initialAnchor={{ id: '145', offset: -8 }}
      style={{ width: 320, height: 400 }}
    />,
  );
  const target = page.locator('[data-message-id="145"]');

  await expect(target).toBeInViewport();
  await expect
    .poll(() =>
      target.evaluate((node) =>
        Math.abs(
          node.getBoundingClientRect().top -
            node.closest('[role=log]')!.getBoundingClientRect().top +
            8,
        ),
      ),
    )
    .toBeLessThan(1);
  await expect(page.locator('[data-message-id="499"]')).not.toBeInViewport();
});

test('captionless albums leave recovery controls clickable at 320px', async ({
  mount,
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 680 });
  await page.route('**/photo.svg', (route) =>
    route.fulfill({
      contentType: 'image/svg+xml',
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"/>',
    }),
  );
  const events: string[] = [];
  const attachments = ['a', 'b'].map((id) => ({
    id,
    kind: 'image' as const,
    name: id,
    size: 123,
    url: '/photo.svg',
  }));
  const log = await mount(
    <MessageList
      labels={{
        failed: 'Could not send all the photos in this album',
        unknown: 'The service has not confirmed delivery yet',
        retry: 'Try sending all the photos in this album again',
        check: 'Check the conversation history for this message',
      }}
      messages={(['failed', 'unknown'] as const).map((delivery) => ({
        id: delivery,
        type: 'outgoing',
        createdAt: '2026-03-04T20:30:00Z',
        text: '',
        attachments,
        delivery,
      }))}
      onRetry={(id) => events.push(id)}
      onCheckHistory={(id) => events.push(id)}
    />,
  );

  await expect(log.locator('img')).toHaveCount(4);
  const retry = log.getByRole('button', { name: /Try sending/ });
  const check = log.getByRole('button', { name: /Check the conversation/ });

  await retry.click();
  await check.click();
  await retry.press('Enter');
  await check.press('Enter');
  await expect
    .poll(() => events)
    .toEqual(['failed', 'unknown', 'failed', 'unknown']);
  await expect
    .poll(() =>
      page
        .getByRole('log')
        .evaluate((node) => node.scrollWidth - node.clientWidth),
    )
    .toBe(0);
});

test('MessageList reserves image space and keeps reply and file controls usable at 320px', async ({
  mount,
  page,
}) => {
  const image = {
    id: 'preview',
    kind: 'image',
    name: 'route.svg',
    alt: 'A trail map',
    size: 1200,
    url: '/route.svg',
  } as const;
  const name = 'directions'.repeat(12) + '.txt';
  const createdAt = '2026-03-04T20:30:00Z';
  let release!: () => void;
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });

  await page.route('**/route.svg', async (route) => {
    await held;
    await route.fulfill({
      contentType: 'image/svg+xml',
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="100"/>',
    });
  });
  const actions: string[] = [];

  await mount(
    <MessageList
      style={{ width: 320, boxSizing: 'border-box' }}
      aria-label="Directions"
      messages={[
        {
          id: 'map',
          createdAt,
          type: 'incoming',
          text: 'Start here.',
          author: { id: 'alex', name: 'Alex' },
          attachment: image,
        },
        {
          id: 'local',
          createdAt,
          type: 'outgoing',
          text: '',
          replyTo: {
            state: 'available',
            id: 'map',
            author: 'Alex',
            excerpt: 'Start here.',
          },
          attachment: {
            id: 'file',
            kind: 'file',
            name,
            size: 100,
            url: '/route.txt',
          },
        },
      ]}
      onReply={(id) => actions.push(id)}
      onOpenQuote={(id) => actions.push(id)}
    />,
  );
  const log = page.getByRole('log');
  const preview = log.getByRole('img', { name: image.alt });

  await expect(preview).toBeVisible();
  const box = await preview.boundingBox();

  release();
  await preview.evaluate((img: HTMLImageElement) => img.decode());
  expect(await preview.boundingBox()).toEqual(box);
  expect(
    await log.evaluate((node) => node.scrollWidth - node.clientWidth),
  ).toBe(0);
  await expect(log.getByRole('link', { name: 'Open ' + name })).toBeVisible();
  await log
    .getByRole('button', { name: 'Go to original message' })
    .press('Enter');
  await log.getByRole('button', { name: 'Reply' }).last().press('Space');
  await expect.poll(() => actions).toEqual(['map', 'local']);
});
