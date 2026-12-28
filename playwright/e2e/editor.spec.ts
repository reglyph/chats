import { expect, test, type Page } from '@playwright/test';

function chat(page: Page, name: 'Support' | 'Direct chat' = 'Support') {
  const section = page.getByRole('region', { name, exact: true });
  // Scope assertions to the rendered conversation, since the editor also shows its text.
  const preview = section.locator('[data-rg-theme]');

  return {
    preview,
    log: preview.getByRole('log'),
    draft: preview.getByRole('textbox', { name: 'Message', exact: true }),
    error: section.getByRole('alert'),
    restore: section.getByRole('button', { name: 'Restore example' }),
    async edit(file: 'Chat.jsx' | 'messages.json', source: string) {
      await section.getByRole('button', { name: file, exact: true }).click();
      const editor = section.getByRole('textbox', {
        name: file === 'Chat.jsx' ? 'JSX editor' : 'JSON editor',
        exact: true,
      });

      await editor.click();
      await page.keyboard.press('Control+a');
      await page.keyboard.insertText(source);
    },
  };
}

function layout(heading: string) {
  return `<ChatContainer>
    <ChatHeader heading="${heading}" />
    <MessageList messages={messages} />
    <ChatInput value={draft} onValueChange={setDraft} onSend={send} />
  </ChatContainer>`;
}

const message = {
  id: 'tracking',
  type: 'incoming',
  text: 'The courier is at the door.',
  createdAt: '2026-03-15T12:15:00Z',
};

test('accepts a self-managed composer and keeps the selected quote in local history', async ({
  page,
}) => {
  await page.goto('/');
  const support = chat(page);
  const example = `<ChatContainer height={420} conversationId="sample">
    <MessageList messages={messages} withReplies />
    <ChatInput defaultValue="Received" onSend={sendMessage} />
  </ChatContainer>`;

  await support.edit('messages.json', JSON.stringify([message]));
  await support.edit('Chat.jsx', example);
  await expect(support.draft).toHaveValue('Received');
  await expect(support.preview).toHaveCSS('height', '420px');
  await support.log.getByRole('button', { name: 'Reply' }).click();
  await expect(support.draft).toBeFocused();
  await support.draft.press('Enter');
  await expect(support.draft).toHaveValue('');
  await expect(
    support.log.getByText(message.text, { exact: true }),
  ).toHaveCount(2);
  await support.edit(
    'Chat.jsx',
    example
      .replace('height={420}', 'height="50vh"')
      .replace('withReplies', 'withReplies={false}')
      .replace('defaultValue="Received" ', ''),
  );
  await expect(support.log.getByRole('button', { name: 'Reply' })).toHaveCount(
    0,
  );
  await expect(support.error).toBeHidden();
  await support.edit(
    'Chat.jsx',
    example.replace('defaultValue="Received"', 'value={draft}'),
  );
  await expect(support.error).toContainText('onValueChange');
  await support.edit(
    'Chat.jsx',
    example.replace('height={420}', 'height="url(unknown)"'),
  );
  await expect(support.error).toBeVisible();
});

test('live JSX keeps the last working preview and its conversation through a syntax error', async ({
  page,
}) => {
  await page.goto('/');
  const support = chat(page);

  await support.draft.fill('Where is my order?');
  await support.draft.press('Enter');
  await support.draft.fill('Keep this draft');

  await support.edit('Chat.jsx', layout('Delivery desk'));
  await expect(support.preview.getByText('Delivery desk')).toBeVisible();
  await expect(support.draft).toHaveValue('Keep this draft');
  await support.edit('Chat.jsx', '<ChatContainer>');
  await expect(support.error).toBeVisible();
  await expect(support.preview.getByText('Delivery desk')).toBeVisible();
  await expect(support.log.getByText('Where is my order?')).toHaveCount(1);

  await support.edit('Chat.jsx', layout('Shipping desk'));
  await expect(support.error).toBeHidden();
  await expect(support.preview.getByText('Shipping desk')).toBeVisible();
  await expect(support.draft).toHaveValue('Keep this draft');
  await support.draft.press('Enter');
  await expect(support.log.getByText('Keep this draft')).toHaveCount(1);
  await expect(support.log.getByText('Where is my order?')).toHaveCount(1);
});

test('editing history preserves new messages and drafts, and Restore example restores both files', async ({
  page,
}) => {
  await page.goto('/');
  const support = chat(page);

  await support.edit('Chat.jsx', layout('Shipment status'));
  await expect(support.preview.getByText('Shipment status')).toBeVisible();
  await support.draft.fill('Can you leave it outside?');
  await support.draft.press('Enter');
  await support.draft.fill('My draft');

  await support.edit('messages.json', JSON.stringify([message]));
  await expect(support.log.getByText(message.text)).toBeVisible();
  await expect(support.log.getByText('Can you leave it outside?')).toHaveCount(
    1,
  );
  await expect(support.draft).toHaveValue('My draft');
  await support.edit('messages.json', '[{');
  await expect(support.error).toBeVisible();
  await expect(support.log.getByText(message.text)).toBeVisible();
  await expect(support.draft).toHaveValue('My draft');

  await support.restore.click();
  await expect(support.error).toBeHidden();
  await expect(support.preview.getByText('Mia Chen')).toBeVisible();
  await expect(support.log.getByText('Wave headphones')).toBeVisible();
  await expect(support.log.getByText(message.text)).toHaveCount(0);
});

test('history rejects duplicate and reserved IDs and accepts corrections', async ({
  page,
}) => {
  await page.goto('/');
  const support = chat(page);

  for (const invalid of [[message, message], [{ ...message, id: 'local-1' }]]) {
    await support.edit('messages.json', JSON.stringify(invalid));
    await expect(support.error).toBeVisible();
    await expect(support.log.getByText(message.text)).toHaveCount(0);
    await support.edit(
      'messages.json',
      JSON.stringify([{ ...message, text: 'History corrected' }]),
    );
    await expect(support.error).toBeHidden();
    await expect(support.log.getByText('History corrected')).toHaveCount(1);
  }
});

test('the editor keeps the last history on unsupported fields and formats message time', async ({
  page,
}) => {
  await page.goto('/');
  const support = chat(page);

  await support.edit('messages.json', JSON.stringify([message]));
  await expect(support.log.getByText(message.text)).toBeVisible();
  await support.edit(
    'messages.json',
    JSON.stringify([{ ...message, text: 'Hidden', unavailable: true }]),
  );
  await expect(support.error).toContainText('unsupported field');
  await expect(support.log.getByText(message.text)).toBeVisible();
  await expect(support.log.getByText('Hidden')).toHaveCount(0);
  await support.edit('messages.json', JSON.stringify([message]));
  await support.edit(
    'Chat.jsx',
    layout('Support').replace(
      'heading="Support"',
      'heading="Support" subtitle={<Message.Time dateTime="2026-03-15T12:15:00Z" />}',
    ),
  );
  await expect(support.error).toBeHidden();
  await expect(
    support.preview.locator('header time, .rg-chat-header time'),
  ).toHaveText('12:15');
});

test('Compare keeps JSX, history and validation errors local to each chat', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Compare', exact: true }).click();
  const support = chat(page);
  const direct = chat(page, 'Direct chat');

  await support.edit('Chat.jsx', layout('Order tracking'));
  await direct.edit('Chat.jsx', layout('Skating plans'));
  await support.edit('messages.json', JSON.stringify([message]));
  await expect(support.preview.getByText('Order tracking')).toBeVisible();
  await expect(support.log.getByText(message.text)).toBeVisible();
  await expect(direct.preview.getByText('Skating plans')).toBeVisible();
  await expect(direct.log.getByText(message.text)).toHaveCount(0);
  await direct.edit('Chat.jsx', '<ChatContainer>');
  await expect(direct.error).toBeVisible();
  await expect(support.error).toBeHidden();
  await expect(support.log.getByText(message.text)).toBeVisible();
  await direct.restore.click();
  await expect(direct.preview.getByText('Alex Morgan')).toBeVisible();
  await expect(support.preview.getByText('Order tracking')).toBeVisible();
});

test('the JSX editor rejects arbitrary JavaScript expressions', async ({
  page,
}) => {
  await page.goto('/');
  const support = chat(page);
  const expression = layout('Original').replace(
    'heading="Original"',
    'heading={"changed".toUpperCase()}',
  );

  await support.edit('Chat.jsx', expression);
  await expect(support.error).toBeVisible();
  await expect(support.preview.getByText('Mia Chen')).toBeVisible();
  await expect(support.preview.getByText('CHANGED')).toHaveCount(0);
});

test('long editor lines and preview content fit a 320px page', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 680 });
  await page.goto('/');
  const support = chat(page);
  const text = 'A'.repeat(500);

  await support.edit('Chat.jsx', layout('Mobile view'));
  await expect(support.preview.getByText('Mobile view')).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
    .toBe(320);
  await support.edit('messages.json', JSON.stringify([{ ...message, text }]));
  await expect(support.log.getByText(text)).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
    .toBe(320);
  expect(
    await support.log.evaluate((el) => el.scrollWidth - el.clientWidth),
  ).toBe(0);
});

test('side by side keeps the preview in view and Escape then Tab leaves the editor', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1080, height: 800 });
  await page.goto('/');
  const support = chat(page);
  const split = page.getByRole('button', { name: 'Side by side' });
  const editor = page.getByRole('textbox', { name: 'JSX editor' });

  await expect(editor.locator('.token-type').first()).toHaveText(
    'ChatContainer',
  );
  await split.click();
  await expect(split).toHaveAttribute('aria-pressed', 'true');
  await expect(support.preview).toBeInViewport({ ratio: 0.95 });
  await expect(editor).toBeInViewport();
  const panel = await support.preview.boundingBox();
  const pane = await editor.boundingBox();

  expect(pane!.x).toBeGreaterThan(panel!.x + panel!.width);

  const styled = layout('Custom palette').replace(
    '<ChatContainer>',
    `<ChatContainer theme="dark" style={{ '--rg-accent': '#8edbaa' }}>
    {/* Custom color */}`,
  );

  await support.edit('Chat.jsx', styled);
  await expect(support.preview).toHaveAttribute('data-rg-theme', 'dark');
  await expect(
    support.log.locator('.rg-message_type_outgoing').first(),
  ).toHaveCSS('background-color', 'rgb(142, 219, 170)');
  await expect(editor).toBeFocused();
  await expect(editor).toHaveAccessibleDescription(/Esc then Tab/);
  await editor.press('Escape');
  await page.keyboard.press('Tab');
  await expect(editor).not.toBeFocused();
});

test('invalid file indicators persist across tabs until a correction or restore', async ({
  page,
}) => {
  await page.goto('/');
  const support = chat(page);

  await support.edit('Chat.jsx', '<ChatContainer theme={window} />');
  await expect(support.error).toContainText('Line 1, column');
  await support.edit(
    'messages.json',
    JSON.stringify([{ ...message, id: 'order', text: 'Order #6789' }]),
  );
  await expect(support.log.getByText('Order #6789')).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Chat.jsx' }),
  ).toHaveAccessibleDescription(/Line 1/);
  await expect(
    page
      .getByRole('region', { name: 'Support', exact: true })
      .getByText('Live', { exact: true }),
  ).toBeHidden();
  await support.restore.click();
  await expect(
    page
      .getByRole('region', { name: 'Support', exact: true })
      .getByText('Live', { exact: true }),
  ).toBeVisible();
});
