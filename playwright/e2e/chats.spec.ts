import { expect, test } from '@playwright/test';
import axe from 'axe-core';

test('Tab follows the page order and the inbox keeps its keyboard shortcuts', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1360, height: 800 });

  if (browserName === 'chromium')
    await page.addInitScript({ content: axe.source });

  await page.goto('/?view=chats');
  const chats = page.getByRole('region', { name: 'Chats preview' });
  const log = chats.getByRole('log');
  const field = chats.getByRole('textbox');
  const search = chats.getByRole('searchbox');
  const inbox = chats.getByRole('navigation');
  const results = inbox.getByRole('list').getByRole('button');

  await expect(field).not.toBeFocused();
  await expect(search).not.toBeFocused();
  await field.click();
  await page.keyboard.press('Tab');
  await expect(field).not.toBeFocused();
  await expect(search).not.toBeFocused();
  await search.click();
  const header = await search.boundingBox();

  await page.keyboard.press('ArrowUp');
  await expect(results.last()).toBeFocused();
  await expect(results.last()).toBeInViewport();
  expect(await inbox.evaluate((node) => node.scrollTop)).toBeGreaterThan(0);
  expect(await search.boundingBox()).toEqual(header);
  await page.keyboard.press('Home');
  await expect(results.first()).toBeFocused();
  await expect(results.first()).toBeInViewport();
  await page.keyboard.press('Escape');
  await expect(search).toBeFocused();

  if (browserName === 'chromium') {
    const violations = await chats.evaluate(async (node) => {
      const engine = (window as Window & { axe?: typeof axe }).axe!;
      const result = await engine.run(node, {
        runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
      });

      return result.violations.map(({ id, nodes }) => ({
        id,
        targets: nodes.map((entry) => entry.target),
      }));
    });

    expect(violations).toEqual([]);
  }

  await page.keyboard.press('Tab');
  await expect(chats.locator('.thread-options')).toBeFocused();
  await expect(log).toHaveAttribute('tabindex', '-1');
  const before = await log.evaluate((el) => el.scrollTop);

  expect(before).toBeGreaterThan(0);
  await page.keyboard.press('Tab');
  await expect(
    log.getByRole('button', { name: 'Go to the first message' }),
  ).toBeFocused();
  expect(await log.evaluate((el) => el.scrollTop)).toBe(before);
  await page.keyboard.press('Enter');
  await expect.poll(() => log.evaluate((el) => el.scrollTop)).toBe(0);
  await page.keyboard.press('Escape');
  await expect(field).toBeFocused();
});

test('the composer shows one keyboard outline and only offers Send for a draft', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1360, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/?view=chats');
  const chats = page.getByRole('region', { name: 'Chats preview' });
  const composer = chats.locator('.rg-chat-input');
  const field = composer.getByRole('textbox');
  const attach = composer.getByRole('button', { name: 'Attach file' });
  const send = composer.getByRole('button', { name: 'Send', exact: true });

  await field.click();
  await expect(composer.getByRole('button')).toHaveCount(1);
  await expect(attach).toBeVisible();
  await expect(composer).toHaveCSS('outline-style', 'none');
  const idleBorder = await field.evaluate(
    (el) => getComputedStyle(el).borderBottomColor,
  );

  await attach.press('Tab');
  await expect(field).toBeFocused();
  await expect(composer).toHaveCSS('outline-style', 'solid');
  await expect(field).toHaveCSS('outline-style', 'none');
  await expect(field).toHaveCSS('border-bottom-color', idleBorder);

  const idle = await field.boundingBox();
  const clip = await attach.boundingBox();

  expect(clip!.x + clip!.width).toBeLessThanOrEqual(idle!.x);
  const row = await composer.boundingBox();

  await page.keyboard.type('On my way!');
  await expect(send).toBeEnabled();
  await expect(send).toHaveCSS('animation-name', 'chats-send-in');
  const draft = await field.boundingBox();

  expect(draft!.x).toBe(idle!.x);
  expect((await send.boundingBox())!.x).toBeGreaterThanOrEqual(
    draft!.x + draft!.width,
  );
  expect(await composer.boundingBox()).toEqual(row);
  await send.click();
  await expect(field).toHaveValue('');
  await expect(send).toHaveCount(0);
  await expect(attach).toBeVisible();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await composer.locator('input[type=file]').setInputFiles({
    name: 'note.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('See you tomorrow'),
  });
  await expect(send).toBeEnabled();
  await expect(send).toHaveCSS('animation-name', 'none');
});

test('switches conversations without losing drafts or files', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1360, height: 940 });
  await page.goto('/?view=chats');
  const chats = page.getByRole('region', { name: 'Chats preview' });
  const log = chats.getByRole('log');
  const input = chats.getByRole('textbox');
  const search = chats.getByRole('searchbox');
  const danila = chats.getByRole('button', { name: /Danila P\./ });
  const kristina = chats.getByRole('button', { name: /Kristina S\./ });

  await expect(log.getByText('How about next weekend?')).toBeVisible();
  await expect(log.getByText('Julia Satira', { exact: true })).toBeVisible();
  await expect(chats.getByRole('button', { name: /Julia S\./ })).toBeVisible();
  await expect(danila).toHaveAttribute('aria-current', 'true');
  await expect(danila.getByLabel('Seen')).toBeVisible();
  await expect(danila.locator('time')).toHaveAttribute(
    'title',
    /\d{4}.+\d\d:\d\d:\d\d/,
  );
  await page.evaluate(() => document.fonts.ready);

  if (info.project.name === 'chromium') {
    await page.screenshot({ path: info.outputPath('chats.png') });
  }

  await input.fill('See you tomorrow!');
  await chats.locator('input[type=file]').setInputFiles({
    name: 'Schedule.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('10 AM'),
  });
  await search.fill('Kristina');
  await expect(search).toBeFocused();
  await expect(search).toHaveCSS('outline-style', 'none');
  await expect(search).toHaveCSS('box-shadow', 'none');
  await expect(danila).toHaveCount(0);
  await expect(kristina.getByLabel('2 unread messages')).toBeVisible();
  await kristina.click();
  await expect(kristina.getByLabel('2 unread messages')).toHaveCount(0);
  await expect(input).toHaveValue('');
  const transfer = await page.evaluateHandle(() => {
    const data = new DataTransfer();

    data.items.add(new File(['hello'], 'Notes.txt', { type: 'text/plain' }));

    return data;
  });

  await log.dispatchEvent('drop', { dataTransfer: transfer });
  await expect(chats.getByText('Notes.txt', { exact: true })).toBeVisible();
  await expect(
    chats.getByText('Schedule.txt', { exact: true }),
  ).not.toBeVisible();
  await chats.getByRole('button', { name: 'Conversation actions' }).click();
  await chats.getByRole('button', { name: 'Mute chat' }).click();
  await expect(kristina.getByLabel('Muted')).toBeVisible();
  await search.clear();
  await danila.click();
  await expect(input).toHaveValue('See you tomorrow!');
  await expect(chats.getByText('Notes.txt', { exact: true })).not.toBeVisible();
  await chats.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(log.getByText('See you tomorrow!')).toBeVisible();
  await expect(log.getByText('Schedule.txt', { exact: true })).toBeVisible();
  await expect(danila).toContainText('See you tomorrow!');
  await expect(danila.getByLabel('Saved locally')).toBeVisible();
  await expect(log.locator('[data-animation="fade"]')).toHaveCount(1);
  await expect(page.locator('[aria-modal=true]')).toHaveCount(0);
  await chats.getByRole('button', { name: /Julia S\./ }).click();
  await expect(chats.locator('.rg-chat-header:visible')).toContainText(
    'Julia Satira',
  );
  await expect(log.locator('[data-message-id]')).toHaveCount(7);
});

test('every contact has a distinct history and a matching preview', async ({
  page,
}) => {
  await page.goto('/?view=chats');
  const chats = page.getByRole('region', { name: 'Chats preview' });
  const cards = chats.locator('.rg-dialog-card');

  await expect(cards).toHaveCount(12);
  const firstLines = new Set<string>();

  for (const card of await cards.all()) {
    await card.click();
    const log = chats.getByRole('log');
    const rows = log.locator('[data-message-id]');
    const count = await rows.count();

    expect(count).toBeGreaterThanOrEqual(5);
    expect(count).toBeLessThanOrEqual(10);
    firstLines.add(await rows.first().locator('.rg-message__body').innerText());
    await expect(card.locator('.rg-dialog-card__preview')).toHaveText(
      await rows.last().locator('.rg-message__body').innerText(),
    );
    const times = await log
      .locator('time')
      .evaluateAll((nodes) =>
        nodes.map((node) => node.getAttribute('datetime')),
      );

    expect(times).toEqual([...times].sort());
  }

  expect(firstLines.size).toBe(12);
});

test('customizes the inbox and conversation independently of other previews', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1360, height: 940 });
  await page.goto('/?view=chats');
  const demo = page.getByRole('region', { name: 'Chats', exact: true });
  const chats = demo.getByRole('region', { name: 'Chats preview' });
  const input = chats.getByRole('textbox');
  const bubble = chats.locator('.rg-message_type_outgoing').last();

  await input.fill('My draft');
  await demo.getByRole('button', { name: 'Dark', exact: true }).click();
  await demo.getByRole('button', { name: 'Blue', exact: true }).click();
  await demo.getByRole('slider').press('End');
  await expect(demo.getByRole('slider')).toHaveCSS('outline-style', 'none');
  await expect(bubble).toHaveCSS('background-color', 'rgb(123, 170, 255)');
  await expect(bubble).toHaveCSS('border-top-left-radius', '24px');
  await expect(chats.locator('[data-rg-theme=dark]')).toHaveCount(2);
  await chats.locator('.rg-chat-header__heading').click();

  if (info.project.name === 'chromium')
    await page.screenshot({ path: info.outputPath('chats-dark.png') });

  for (const name of [
    'Timestamps',
    'Read receipts',
    'Avatars',
    'Message previews',
    'Typing indicator',
    'Scrollbar',
    'Attachments',
    'Disable input',
  ]) {
    await demo.getByRole('switch', { name, exact: true }).click();
  }

  await expect(
    chats.locator(
      'time, .chat-receipt, .portrait, .rg-chat-scrollbar__overlay, .rg-typing-indicator, input[type=file]',
    ),
  ).toHaveCount(0);
  await expect(chats.locator('.rg-dialog-card__preview').first()).toBeEmpty();
  await expect(input).toBeDisabled();
  await page.getByRole('button', { name: 'Direct chat', exact: true }).click();
  await expect(
    page
      .getByRole('region', { name: 'Direct chat', exact: true })
      .getByRole('button', { name: 'Light' }),
  ).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Chats', exact: true }).click();
  await expect(input).toBeDisabled();
  await demo.getByRole('button', { name: 'Reset', exact: true }).click();
  await expect(input).toBeEnabled();
  await expect(input).toHaveValue('My draft');
  await expect(bubble).toHaveCSS('border-top-left-radius', '8px');
  await expect(
    chats.getByRole('button', { name: 'Attach file' }),
  ).toBeVisible();
  await expect(chats.locator('.rg-typing-indicator')).toContainText('Danila');
});

test('edits chats.json, keeps the last valid preview and restores the sample', async ({
  page,
}) => {
  await page.goto('/?view=chats');
  const demo = page.getByRole('region', { name: 'Chats', exact: true });
  const preview = demo.getByRole('region', { name: 'Chats preview' });

  await demo.getByRole('button', { name: 'chats.json' }).click();
  const editor = demo.getByRole('textbox', { name: 'JSON editor' });
  const edit = async (json: string) => {
    await editor.click();
    await page.keyboard.press('Control+a');
    await page.keyboard.insertText(json);
  };
  const contact = {
    id: 'danila',
    name: 'Taylor Bell',
    online: true,
    typing: true,
    messages: [
      { type: 'incoming', text: 'Same table?', minutesAgo: 1 },
      { type: 'outgoing', text: 'Lunch at noon?', minutesAgo: 6 },
    ],
  };

  await preview.getByRole('textbox').fill('Spare draft');
  await edit(JSON.stringify([contact]));
  await expect(preview.locator('.rg-dialog-card')).toHaveCount(1);
  await expect(preview.locator('.rg-dialog-card__preview')).toHaveText(
    'Same table?',
  );
  await expect(preview.locator('.rg-typing-indicator')).toContainText(
    'Taylor is typing',
  );
  await expect(preview.getByRole('textbox')).toHaveValue('Spare draft');
  await edit(JSON.stringify([contact, contact]));
  await expect(demo.getByRole('alert')).toContainText('unique string id');
  await expect(preview.getByText('Taylor Bell')).toBeVisible();
  await edit('[{');
  await expect(demo.getByRole('alert')).toContainText('JSON syntax');
  await demo.getByRole('button', { name: 'Restore example' }).click();
  await expect(demo.getByRole('alert')).toHaveCount(0);
  await expect(preview.locator('.rg-dialog-card')).toHaveCount(12);
  await expect(preview.getByRole('textbox')).toHaveValue('Spare draft');
});

for (const ids of ['explicit', 'derived']) {
  test(`inserting an older row keeps the selected reply with ${ids} message IDs`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.goto('/?view=chats');
    const panel = page.getByRole('region', { name: 'Chats', exact: true });
    const preview = panel.getByRole('region', { name: 'Chats preview' });
    const field = preview.getByRole('textbox');
    const history = preview.getByRole('log');

    await panel.getByRole('button', { name: 'chats.json' }).click();
    const editor = panel.getByRole('textbox', { name: 'JSON editor' });
    const edit = async (messages: object[]) => {
      await editor.click();
      await page.keyboard.press('Control+a');
      await page.keyboard.insertText(
        JSON.stringify([{ id: 'lee', name: 'Lee', messages }]),
      );
    };

    const a = {
      id: ids === 'explicit' ? 'a' : undefined,
      minutesAgo: 8,
      type: 'incoming',
      text: 'First question',
    };
    const b = {
      id: ids === 'explicit' ? 'b' : undefined,
      minutesAgo: 2,
      type: 'incoming',
      text: 'Other question',
    };
    const c = {
      ...b,
      id: ids === 'explicit' ? 'c' : undefined,
      text: 'Selected question',
    };

    await edit([a, b, c]);
    await expect(history.getByText(c.text)).toBeVisible();
    await field.fill('Only for C');
    await field.press('Alt+ArrowUp');
    await page.keyboard.press('Enter');
    await expect(
      preview.getByRole('button', { name: 'Cancel reply' }),
    ).toBeVisible();
    await edit([a, b, ids === 'explicit' ? { ...c, id: b.id } : b]);
    await expect(panel.getByRole('alert')).toContainText('unique message id');
    await edit([
      {
        ...a,
        id: ids === 'explicit' ? 'older' : undefined,
        minutesAgo: 12,
        text: 'Earlier question',
      },
      a,
      b,
      c,
    ]);
    await expect(history.getByText('Earlier question')).toBeVisible();
    await expect(field).toHaveValue('Only for C');
    await field.press('Enter');
    const sent = history.locator('[data-message-id]').last();

    await expect(sent).toContainText('Only for C');
    await expect(sent).toContainText(c.text);
    await expect(sent).not.toContainText(b.text);
  });
}

test('Chats.jsx updates both panes without replacing a conversation or its draft', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto('/?view=chats');
  const demo = page.getByRole('region', { name: 'Chats', exact: true });
  const preview = demo.getByRole('region', { name: 'Chats preview' });
  const composer = preview.getByRole('textbox');
  const search = preview.getByRole('searchbox');

  await preview.getByRole('button', { name: /Julia S\./ }).click();
  await composer.fill('Still here');
  await composer.press('Enter');
  await composer.fill('Draft for Julia');
  await preview
    .getByRole('region', { name: 'Julia Satira' })
    .locator('input[type=file]')
    .setInputFiles({
      name: 'Sketch.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('Hello'),
    });
  await demo.getByRole('button', { name: 'Edit code' }).click();
  await expect(search).toBeInViewport();
  await expect(composer).toBeInViewport();
  const editor = demo.getByRole('textbox', { name: 'JSX editor' });
  const jsx = `<ChatContainer theme="dark" accent="blue">
    <ChatSidebar>
      <Search placeholder="Find a friend" value={query} onValueChange={setQuery} />
      <DialogList items={matches} activeId={active} onSelect={open} renderCard={renderCard} />
    </ChatSidebar>
    <ChatContainer>
      <ChatHeader heading="Weekend plans" subtitle={<Status status="online" />} />
      <MessageList messages={messages} dateSeparators={false} />
      <ChatInput withAttachments placeholder="Send a note" value={draft} onValueChange={setDraft} onSend={send} />
    </ChatContainer>
  </ChatContainer>`;
  const edit = async (source: string) => {
    await editor.click();
    await page.keyboard.press('Control+a');
    await page.keyboard.insertText(source);
  };

  await edit(jsx);
  await expect(search).toHaveAttribute('placeholder', 'Find a friend');
  await expect(composer).toHaveAttribute('placeholder', 'Send a note');
  const header = preview.locator('.rg-chat-header:visible');

  await expect(header).toContainText('Weekend plans');
  await expect(preview.locator('.chat-detail:visible')).toHaveAttribute(
    'data-rg-theme',
    'dark',
  );
  await expect(preview.getByRole('log').locator('.rg-separator')).toHaveCount(
    0,
  );

  for (const invalid of [
    '<ChatContainer>',
    jsx.replace('value={query}', 'value={query.trim()}'),
    jsx.replace('onSelect={open}', 'onSelect={send}'),
    jsx.replace(
      'heading="Weekend plans"',
      'heading={<span><MessageList messages={messages} /></span>}',
    ),
  ]) {
    await edit(invalid);
    await expect(demo.getByRole('alert')).toContainText('Line ');
    await expect(header).toContainText('Weekend plans');
  }

  await edit(jsx.replace('Weekend plans', 'New title'));
  await expect(demo.getByRole('alert')).toHaveCount(0);
  await expect(header).toContainText('New title');
  await expect(composer).toHaveValue('Draft for Julia');
  await expect(preview.getByText('Sketch.txt', { exact: true })).toBeVisible();
  await expect(preview.getByRole('log')).toContainText('Still here');
  await search.fill('Eli');
  await preview.getByRole('button', { name: /Eli B\./ }).click();
  await expect(composer).toHaveValue('');
  await search.clear();
  await preview.getByRole('button', { name: /Julia S\./ }).click();
  await expect(composer).toHaveValue('Draft for Julia');
  await demo.getByRole('button', { name: 'Restore example' }).click();
  await expect(preview.locator('.rg-chat-header:visible')).toContainText(
    'Julia Satira',
  );
  await demo.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(header).toContainText('New title');
  await expect(composer).toHaveValue('Draft for Julia');
});

test('phone editor finds the selected JSON entry and keeps errors and both file tabs on screen', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 680 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?view=chats');
  const preview = page.getByRole('region', { name: 'Chats preview' });
  const panel = page.getByRole('group', { name: 'Chats editor' });
  const data = panel.getByRole('button', { name: 'chats.json' });
  const file = panel.getByRole('button', { name: 'Chats.jsx' });

  await preview.getByRole('button', { name: /Julia S\./ }).click();
  await preview.getByRole('textbox').fill('Keep me');
  await page.getByRole('button', { name: 'Edit code' }).click();
  await expect(panel).toBeFocused();
  await expect(panel).toBeInViewport({ ratio: 0.99 });
  const before = await panel.boundingBox();

  await expect(file).toHaveAttribute('aria-pressed', 'true');
  await data.click();
  const julia = panel.getByText('"julia"', { exact: true });

  await expect(julia).toBeInViewport();
  await panel.getByRole('button', { name: 'Jump to Julia Satira' }).click();
  const editor = panel.getByRole('textbox', { name: 'JSON editor' });

  await expect(editor).toBeFocused();
  await expect(julia).toBeInViewport();
  await page.keyboard.press('Control+a');
  await page.keyboard.insertText('[{');
  await expect(panel.getByRole('alert')).toContainText(
    /Line 1, column \d+.*JSON syntax/,
  );
  await expect(panel.getByRole('alert')).toBeInViewport({ ratio: 1 });
  await expect(data).toBeInViewport({ ratio: 1 });
  expect(await panel.boundingBox()).toEqual(before);
  await panel.getByRole('button', { name: 'Restore example' }).click();
  await expect(panel.getByRole('alert')).toHaveCount(0);
  await expect(julia).toBeInViewport();
  await panel.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(
    panel.getByRole('button', { name: 'Restore example' }),
  ).toBeFocused();
  await expect(panel.getByRole('alert')).toBeInViewport({ ratio: 1 });
  await expect(file).toBeInViewport({ ratio: 1 });
  await panel.getByRole('button', { name: 'Back to preview' }).click();
  await expect(preview.getByRole('textbox')).toHaveValue('Keep me');
  await expect(preview.getByRole('textbox')).toBeInViewport();
});

test('opening a chat focuses its composer without highlighting and Back leaves search alone', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.getByRole('button', { name: 'Chats', exact: true }).click();
  const chats = page.getByRole('region', { name: 'Chats preview' });
  const search = chats.getByRole('searchbox');
  const field = chats.getByRole('textbox');

  await expect(search).toBeVisible();
  await expect(chats.getByRole('log')).toHaveCount(0);
  await search.fill('Danila');
  await chats.getByRole('button', { name: /Danila P\./ }).click();
  await expect(field).toBeFocused();
  await expect(chats.locator('.rg-chat-input')).toHaveCSS(
    'outline-style',
    'none',
  );
  await expect(field).toHaveCSS('outline-style', 'none');
  await expect(search).not.toBeVisible();
  const log = chats.getByRole('log');

  await expect
    .poll(() =>
      log.evaluate((el) => el.scrollHeight - el.clientHeight - el.scrollTop),
    )
    .toBeLessThanOrEqual(1);

  if (info.project.name === 'chromium')
    await page.screenshot({ path: info.outputPath('chats-mobile.png') });

  await page.keyboard.type('Keep this draft');
  await chats.getByRole('button', { name: 'Back to chats' }).click();
  await expect(search).toBeVisible();
  // The old Back handler moved focus on the next animation frame.
  await page.evaluate(() => new Promise<number>(requestAnimationFrame));
  await expect(search).toHaveValue('Danila');
  await expect(search).not.toBeFocused();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  await search.press('Enter');
  await expect(field).toBeFocused();
  await expect(field).toHaveValue('Keep this draft');
  await expect(chats.locator('.rg-chat-input')).toHaveCSS(
    'outline-style',
    'none',
  );
  await chats.getByRole('button', { name: 'Back to chats' }).press('Enter');
  await expect(chats.getByRole('navigation', { name: 'Inbox' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(search).toBeFocused();
});

test('the inbox applies the autofocus preference only when opening a chat', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1360, height: 900 });
  await page.goto('/?view=chats');
  const demo = page.getByRole('region', { name: 'Chats', exact: true });
  const chats = demo.getByRole('region', { name: 'Chats preview' });
  const field = chats.getByRole('textbox');
  const toggle = demo.getByRole('switch', { name: 'Focus input on open' });

  await toggle.uncheck();
  await chats.getByRole('button', { name: /Kristina S\./ }).click();
  await expect(field).not.toBeFocused();
  await toggle.check();
  await expect(field).not.toBeFocused();
  await chats.getByRole('button', { name: /Danila P\./ }).click();
  await expect(field).toBeFocused();
  await expect(chats.locator('.rg-chat-input:visible')).toHaveCSS(
    'outline-style',
    'none',
  );
  await chats.getByRole('button', { name: 'Attach file' }).press('Tab');
  await expect(field).toBeFocused();
  await expect(chats.locator('.rg-chat-input:visible')).toHaveCSS(
    'outline-style',
    'solid',
  );
  const search = chats.getByRole('searchbox');

  await search.fill('Danila');
  await search.press('Enter');
  await expect(field).toBeFocused();
  await expect(chats.locator('.rg-chat-input:visible')).toHaveCSS(
    'outline-style',
    'none',
  );
});

test('applies the selected clock, date labels, animation and disabled state', async ({
  page,
}, info) => {
  await page.goto('/');
  const panel = page.locator('.demo:not([hidden]) .panel');
  const time = panel.locator('time').first();
  const iso = await time.getAttribute('datetime');

  await page.getByRole('button', { name: 'Chat settings' }).click();
  const options = page.getByRole('dialog', { name: 'Chat settings' });

  if (info.project.name === 'chromium')
    await page.screenshot({ path: info.outputPath('chats-preferences.png') });

  await options.getByLabel('Time zone').selectOption('Asia/Tokyo');
  await options.getByLabel('Time zone').focus();
  await expect(options.getByLabel('Time zone')).toHaveCSS(
    'outline-style',
    'none',
  );
  await options.getByLabel('Day separators').selectOption('off');
  await options.getByLabel('New messages').selectOption('slide');
  await options.getByRole('button', { name: 'Done' }).click();
  const clock = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Tokyo',
    timeStyle: 'short',
  });

  await expect(time).toHaveText(clock.format(new Date(iso!)));
  await expect(time).toHaveAttribute('title', /\d{4}.+\d\d:\d\d:\d\d/);
  await expect(panel.locator('.rg-separator')).toHaveCount(0);
  const input = panel.getByRole('textbox');

  await input.fill('Check settings');
  await expect(input).toBeFocused();
  await expect(input).toHaveCSS('outline-style', 'none');
  await expect(input).toHaveCSS('box-shadow', 'none');
  await input.press('Enter');
  const last = panel.locator('[data-message-id]').last();

  await expect(last).toHaveAttribute('data-animation', 'slide');
  await expect(last.locator('.rg-message')).toHaveCSS(
    'animation-name',
    'rg-message-in',
  );
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(last.locator('.rg-message')).toHaveCSS('animation-name', 'none');
  await last.focus();
  await expect(last).toHaveCSS('outline-style', 'none');
  await panel.getByRole('button', { name: 'Send settings' }).click();
  await panel.getByLabel('Disable input').check();
  await expect(input).toBeDisabled();
  await expect(panel.locator('.rg-chat-input')).toHaveCSS('opacity', '0.48');
});
