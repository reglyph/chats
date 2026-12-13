import { expect, test } from '@playwright/experimental-ct-react';
import { MessageList } from '../index';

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
