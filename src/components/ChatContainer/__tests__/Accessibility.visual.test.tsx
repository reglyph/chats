import { expect, test } from '@playwright/experimental-ct-react';
import {
  ChatContainer,
  MessageList,
  ChatHeader,
  Message,
  MessageGroup,
  Loader,
  Avatar,
  Separator,
  Search,
  ChatInput,
} from '../../index';

test('native hidden wins over each component layout', async ({ mount }) => {
  const root = await mount(
    <div>
      <ChatHeader hidden heading="Header" />
      <Message hidden type="incoming">
        Bubble
      </Message>
      <MessageGroup hidden>Group</MessageGroup>
      <Loader hidden label="Loading" />
      <Avatar hidden name="Alex" />
      <Separator hidden>Day</Separator>
    </div>,
  );
  const children = root.locator(':scope > [hidden]');

  await expect(children).toHaveCount(6);

  for (const node of await children.all())
    await expect(node).toHaveCSS('display', 'none');
});

test('both fields show a keyboard underline and keep their idle style on click', async ({
  mount,
  page,
}) => {
  const root = await mount(
    <div>
      <button type="button">Start</button>
      <Search value="" onValueChange={() => {}} />
      <ChatInput value="" onValueChange={() => {}} onSend={() => {}} />
    </div>,
  );

  await root.getByRole('button', { name: 'Start' }).focus();

  for (const field of [
    root.getByRole('searchbox'),
    root.getByRole('textbox'),
  ]) {
    const initial = await field.evaluate(
      (el) => getComputedStyle(el).borderBottomColor,
    );

    await page.keyboard.press('Tab');
    await expect(field).toBeFocused();
    await expect(field).not.toHaveCSS('border-bottom-color', initial);
    await expect(field).toHaveCSS('border-top-color', initial);
    await field.click();
    await expect(field).toHaveCSS('border-bottom-color', initial);
  }
});

const sample = [
  {
    id: 'order',
    type: 'incoming' as const,
    text: 'Your order is ready.',
    createdAt: '2026-03-04T20:30:00Z',
  },
];

test('a keyboard reply scrolls the composer into view and respects a canceled form reset', async ({
  mount,
  page,
}) => {
  await page.setViewportSize({ width: 568, height: 320 });
  const form = await mount(
    <form>
      <ChatContainer height={500}>
        <MessageList messages={sample} />
        <ChatInput defaultValue="Initial" onSend={() => {}} />
      </ChatContainer>
      <button type="reset">Reset</button>
    </form>,
  );
  const field = form.getByRole('textbox');
  const reply = form.getByRole('button', { name: 'Reply' });

  await reply.focus();
  await reply.press('Enter');
  await expect(field).toBeFocused();
  await expect(field).toBeInViewport({ ratio: 1 });
  await field.fill('Keep this');
  await page.evaluate(() =>
    document.addEventListener('reset', (e) => e.preventDefault(), {
      once: true,
    }),
  );
  const reset = form.getByRole('button', { name: 'Reset' });

  await reset.click();
  await expect(field).toHaveValue('Keep this');
  await expect(
    form.getByRole('button', { name: 'Cancel reply' }),
  ).toBeVisible();
  await reset.press('Enter');
  await expect(field).toHaveValue('Initial');
  await expect(form.getByRole('button', { name: 'Cancel reply' })).toHaveCount(
    0,
  );
});

test('updates reply actions with the parent fieldset and responsive visibility', async ({
  mount,
  page,
}) => {
  await page.setViewportSize({ width: 568, height: 420 });
  await page.addStyleTag({
    content: '@media(max-width:500px){.only-wide{visibility:hidden}}',
  });
  const root = await mount(
    <ChatContainer height={380}>
      <MessageList messages={sample} />
      <fieldset disabled className="only-wide" style={{ width: 300 }}>
        <ChatInput onSend={() => {}} />
      </fieldset>
    </ChatContainer>,
  );
  const reply = root.getByRole('button', { name: 'Reply' });

  await expect(reply).toHaveCount(0);
  await root
    .locator('fieldset')
    .evaluate((field) => field.removeAttribute('disabled'));
  await expect(reply).toBeEnabled();
  await page.setViewportSize({ width: 490, height: 420 });
  await expect(reply).toHaveCount(0);
  await page.setViewportSize({ width: 568, height: 420 });
  await expect(reply).toBeEnabled();
  await reply.click();
  await expect(root.getByRole('textbox')).toBeFocused();
});
