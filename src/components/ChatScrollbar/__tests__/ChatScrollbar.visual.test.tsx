import { expect, test } from '@playwright/experimental-ct-react';
import { ChatContainer } from '../../ChatContainer/index';
import { MessageList } from '../../MessageList/index';
import { DialogList } from '../../DialogList/index';
import { ChatScrollbar } from '../index';

const messages = Array.from({ length: 40 }, (_, i) => ({
  id: String(i),
  type: 'incoming' as const,
  createdAt: '2026-03-04T20:30:00Z',
  text: 'A message that can wrap as the viewport changes ' + i,
}));

test('hover and drag keep the same message width and the rail stays at the right edge', async ({
  mount,
  page,
}) => {
  await mount(
    <ChatContainer style={{ width: 320, height: 240 }}>
      <MessageList messages={messages} style={{ paddingBlock: 6 }} />
    </ChatContainer>,
  );
  const log = page.getByRole('log');
  const rail = log.locator('.rg-chat-scrollbar__track');
  const thumb = log.locator('.rg-chat-scrollbar__thumb');
  const widths = () =>
    log.evaluate((node) => [
      node.clientWidth,
      node.scrollWidth,
      node.querySelector('[data-message-id]')!.clientWidth,
    ]);
  const before = await widths();

  expect(before).toEqual([320, 320, 288]);
  await expect(rail).toBeHidden();
  await log.hover();
  await expect(rail).toHaveCSS('opacity', '1');
  expect(await widths()).toEqual(before);
  const viewport = (await log.boundingBox())!;
  const track = (await rail.boundingBox())!;

  expect(track.x + track.width).toBeCloseTo(viewport.x + viewport.width - 3);
  expect(track.y).toBeCloseTo(viewport.y + 9);
  const start = (await thumb.boundingBox())!;

  expect(start.y + start.height).toBeCloseTo(track.y + track.height, 0);
  await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
  await page.mouse.down();
  await page.mouse.move(viewport.x + viewport.width + 10, viewport.y, {
    steps: 5,
  });
  await expect.poll(() => log.evaluate((node) => node.scrollTop)).toBe(0);
  await expect(rail).toBeVisible();
  expect(await rail.boundingBox()).toEqual(track);
  await page.mouse.up();
  await expect(rail).toBeHidden();
  expect(await widths()).toEqual(before);
  await log.hover();
  await page.mouse.wheel(0, 130);
  await expect
    .poll(() => log.evaluate((node) => node.scrollTop))
    .toBeGreaterThan(0);
  expect(await rail.boundingBox()).toEqual(track);
});

test('custom colors, sizing and overflow respond to late content and resizes', async ({
  mount,
  page,
}) => {
  const region = await mount(
    <ChatScrollbar
      dir="rtl"
      style={{
        'width': 300,
        'height': 160,
        'paddingInline': 12,
        '--rg-scrollbar-width': '8px',
        '--rg-scrollbar-inset': '4px',
        '--rg-scrollbar-thumb': 'navy',
        '--rg-scrollbar-track': 'silver',
      }}
    >
      <div data-content="" style={{ height: 100 }}>
        Updates
      </div>
    </ChatScrollbar>,
  );
  const rail = region.locator('.rg-chat-scrollbar__track');
  const thumb = region.locator('.rg-chat-scrollbar__thumb');
  const resize = (height: number) =>
    region.locator('[data-content]').evaluate((node, value) => {
      node.style.height = value + 'px';
    }, height);

  await region.hover();
  await expect(thumb).toBeHidden();
  await resize(320);
  await expect(rail).toHaveCSS('opacity', '1');
  await expect(rail).toHaveCSS('background-color', 'rgb(192, 192, 192)');
  await expect(thumb).toHaveCSS('background-color', 'rgb(0, 0, 128)');
  await expect(thumb).toHaveCSS('width', '8px');
  await expect(thumb).toHaveCSS('height', '76px');
  const view = (await region.boundingBox())!;
  const box = (await rail.boundingBox())!;

  expect(box.x + box.width).toBe(view.x + view.width - 4);
  await page.mouse.click(box.x + 2, box.y + box.height - 4);
  await expect.poll(() => region.evaluate((node) => node.scrollTop)).toBe(160);
  await resize(640);
  await expect(thumb).toHaveCSS('height', '38px');
  await resize(100);
  await expect(thumb).toBeHidden();
  await region.evaluate((node) => {
    node.style.height = '70px';
  });
  await region.hover();
  await expect(thumb).toBeVisible();
});

test('a chat can hide the bar without disabling scrolling or resetting its position', async ({
  mount,
  page,
}) => {
  const chat = (enabled: boolean) => (
    <ChatContainer withScrollbar={enabled} style={{ height: 220, width: 320 }}>
      <MessageList messages={messages} />
    </ChatContainer>
  );
  const panel = await mount(chat(false));
  const log = page.getByRole('log');
  const thumb = log.locator('.rg-chat-scrollbar__thumb');

  await log.hover();
  await expect(thumb).toHaveCount(0);
  await log.press('Home');
  await expect.poll(() => log.evaluate((node) => node.scrollTop)).toBe(0);
  await log.evaluate((node) => {
    node.scrollTop = 137;
  });
  const size = () =>
    log.evaluate((node) => [
      node.clientWidth,
      node.scrollHeight,
      node.scrollTop,
    ]);
  const before = await size();

  expect(before[0]).toBe(320);
  await panel.update(chat(true));
  await expect(thumb).toBeVisible();
  expect(await size()).toEqual(before);
  await panel.update(chat(false));
  await expect(thumb).toHaveCount(0);
  expect(await size()).toEqual(before);
});

test('the inbox can override a hidden scrollbar without adding a list item to navigation', async ({
  mount,
  page,
}) => {
  const items = messages.map(({ id }) => ({
    id,
    title: 'Guest ' + id,
    unreadCount: 0,
  }));

  await mount(
    <ChatContainer withScrollbar={false} style={{ height: 200, width: 300 }}>
      <DialogList withScrollbar items={items} onSelect={() => {}} />
    </ChatContainer>,
  );
  const list = page.getByRole('list');

  await expect(list.getByRole('listitem')).toHaveCount(items.length);
  await list.hover();
  await expect(list.locator('.rg-chat-scrollbar__thumb')).toBeVisible();
  await list.getByRole('button').first().press('End');
  await expect(list.getByRole('button').last()).toBeFocused();
  expect(await list.evaluate((node) => node.scrollTop)).toBeGreaterThan(0);
});
