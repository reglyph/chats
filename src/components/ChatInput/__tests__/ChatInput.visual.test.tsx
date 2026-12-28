import { expect, test } from '@playwright/experimental-ct-react';
import { ChatInput, type SendPayload } from '../index';
import { ChatContainer } from '../../ChatContainer/index';
import { MessageList } from '../../MessageList/index';

test('shows a history hint only on keyboard entry in a roomy empty field', async ({
  mount,
  page,
}) => {
  const component = await mount(
    <div>
      <button type="button">Start</button>
      <ChatContainer height={320}>
        <MessageList messages={[]} />
        <ChatInput autoFocus onSend={() => {}} />
      </ChatContainer>
    </div>,
  );
  const field = component.getByRole('textbox');
  const start = component.getByRole('button', { name: 'Start' });
  const hint = component.locator('kbd');

  await expect(field).toBeFocused();
  await expect(hint).toBeHidden();
  await start.focus();
  await page.keyboard.press('Tab');
  await expect(field).toBeFocused();
  await expect(hint).toBeVisible();
  const box = (await field.boundingBox())!;
  const keys = (await hint.boundingBox())!;

  expect(keys.x).toBeGreaterThan(box.x + 150);
  expect(keys.x + keys.width).toBeLessThan(box.x + box.width);
  expect(keys.y).toBeGreaterThanOrEqual(box.y);
  expect(keys.y + keys.height).toBeLessThanOrEqual(box.y + box.height);
  await field.fill('Hi');
  await expect(hint).toBeHidden();
  await field.fill('');
  await expect(hint).toBeVisible();
  await page.setViewportSize({ width: 320, height: 480 });
  await expect(hint).toBeHidden();
  await page.setViewportSize({ width: 640, height: 480 });
  await start.click();
  await field.click();
  await expect(hint).toBeHidden();
});

test('autofocus leaves the composer unhighlighted until keyboard re-entry', async ({
  mount,
  page,
}) => {
  const root = await mount(
    <div>
      <button type="button">Start</button>
      <ChatInput
        autoFocus
        value="Draft"
        onValueChange={() => {}}
        onSend={() => {}}
      />
    </div>,
  );
  const field = root.getByRole('textbox');

  await expect(field).toBeFocused();
  const idle = await field.evaluate(
    (el) => getComputedStyle(el).borderTopColor,
  );

  await expect(field).toHaveCSS('border-bottom-color', idle);
  await expect(field).toHaveCSS('outline-style', 'none');
  await root.getByRole('button', { name: 'Start' }).focus();
  await page.keyboard.press('Tab');
  await expect(field).toBeFocused();
  await expect(field).not.toHaveCSS('border-bottom-color', idle);
});

test('a failed file outside the tray remains visible next to the field', async ({
  mount,
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const input = await mount(
    <ChatInput
      value=""
      onValueChange={() => {}}
      onSend={() => {}}
      withAttachments
    />,
  );

  await input.locator('input[type=file]').setInputFiles(
    ['a', 'b', 'c'].map((name) => ({
      name: name + '.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from(name === 'c' ? '' : 'ok'),
    })),
  );
  const error = input.getByRole('alert');

  await expect(error).toBeInViewport();
  await expect(error).toContainText('c.txt');
  await expect(input.getByRole('textbox')).toHaveAttribute(
    'aria-invalid',
    'true',
  );
  await expect(input.getByRole('button', { name: 'Send' })).toBeDisabled();
  await error.getByRole('button', { name: 'c.txt' }).click();
  const remove = input.getByRole('button', { name: 'Remove attachment c.txt' });

  await expect(remove).toBeInViewport();
  await remove.click();
  await expect(error).toHaveCount(0);
  await expect(input.getByRole('button', { name: 'Send' })).toBeEnabled();
});

test('ChatInput supports keyboard file selection and replacement at 320px', async ({
  mount,
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const file = {
    name: 'receipt-'.repeat(12) + '01.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('Order 7'),
  };
  const sent: SendPayload[] = [];
  let selections = 0;
  const props = {
    value: '',
    onValueChange: () => {},
    onFileSelect: () => {
      selections++;
    },
    onSend: (payload: SendPayload) => {
      sent.push(payload);
    },
    filePolicy: { accept: ['text/plain'], maxBytes: 1024 },
    replyTo: {
      state: 'available',
      id: 'original',
      author: 'River',
      excerpt: 'Can you share your receipt?',
    },
    onClearReply: () => {},
    onRemoveAttachment: () => {},
  } as const;
  const composer = await mount(<ChatInput {...props} />);
  const send = composer.getByRole('button', { name: 'Send' });
  const field = composer.getByRole('textbox');

  for (const [index, name] of ['Attach file', 'Replace file'].entries()) {
    const picker = composer.getByRole('button', { name });

    await expect(picker).toHaveAccessibleDescription('TXT · Up to 1 KiB');
    const chooser = page.waitForEvent('filechooser');

    await picker.press('Enter');
    await (await chooser).setFiles(file);
    await expect.poll(() => selections).toBe(index + 1);
    await expect(composer.locator('input[type=file]')).toHaveValue('');
    await composer.update(
      <ChatInput
        {...props}
        attachment={{ state: 'uploading', name: file.name }}
      />,
    );
    await expect(send).toBeDisabled();
    await field.press('Enter');
    expect(sent).toHaveLength(0);
  }

  let retries = 0;

  await composer.update(
    <ChatInput
      {...props}
      attachment={{
        state: 'failed',
        name: file.name,
        error: 'Connection lost.',
      }}
      onRetryUpload={() => {
        retries++;
      }}
    />,
  );
  await expect(composer.getByRole('alert')).toContainText('Connection lost.');
  await expect(send).toBeDisabled();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
  await composer.getByRole('button', { name: 'Retry upload' }).press('Space');
  await expect.poll(() => retries).toBe(1);
  await expect(field).toBeFocused();
  await composer.update(
    <ChatInput
      {...props}
      attachment={{
        state: 'ready',
        file: {
          id: 'receipt',
          kind: 'file',
          name: file.name,
          size: file.buffer.length,
        },
      }}
    />,
  );
  await expect(send).toBeEnabled();
  await field.press('Enter');
  await expect
    .poll(() => sent)
    .toEqual([{ text: '', attachmentId: 'receipt', replyToId: 'original' }]);
});

test('the file limit tooltip follows hover, keyboard focus and the disabled state', async ({
  mount,
  page,
}) => {
  const root = await mount(
    <div>
      <button type="button">Start</button>
      <ChatInput withAttachments onSend={() => {}} />
    </div>,
  );
  const picker = root.getByRole('button', { name: 'Attach file' });
  const limits = root.locator('[role="tooltip"]');

  await expect(limits).toBeHidden();
  await picker.hover();
  await expect(limits).toBeVisible();
  const start = root.getByRole('button', { name: 'Start' });

  await start.hover();
  await expect(limits).toBeHidden();
  await start.focus();
  await page.keyboard.press('Tab');
  await expect(picker).toBeFocused();
  await expect(limits).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(limits).toBeHidden();
  await picker.evaluate((button) => button.setAttribute('disabled', ''));
  await picker.hover({ force: true });
  await expect(limits).toBeHidden();
});
