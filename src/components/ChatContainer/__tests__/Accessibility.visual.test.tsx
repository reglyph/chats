import { expect, test } from '@playwright/experimental-ct-react';
import {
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
