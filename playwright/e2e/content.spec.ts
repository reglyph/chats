import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { api, chat, checkCookieIsolation, gate, holdResponse } from './chat';

const upload = /\/dialogs\/a\/attachments$/;
const download = /\/dialogs\/a\/attachments\/[^/]+$/;
const note = {
  name: 'route.txt',
  mimeType: 'text/plain',
  buffer: Buffer.from('Central Station'),
};
const image = {
  name: 'station.png',
  mimeType: 'image/png',
  buffer: Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
    'base64',
  ),
};

// Leave multipart serialization to the browser. Replaying a request via
// route.fetch can lose WebKit's file bytes.
async function holdUpload(page: Page) {
  const started = gate();
  const resume = gate();
  await page.route(
    upload,
    async (route) => {
      started.open();
      await resume.wait;
      await route.continue();
    },
    { times: 1 },
  );
  return { ready: started.wait, release: resume.open };
}

function controls(page: Page) {
  const view = chat(page);
  return {
    ...view,
    picker: page.locator('.exchange input[type=file]'),
    ready: page.getByRole('status').filter({ hasText: 'Ready to send' }),
    button: (name: string) => page.getByRole('button', { name, exact: true }),
    reply: (text: string) =>
      view.rows
        .filter({ hasText: text })
        .first()
        .getByRole('button', { name: 'Reply', exact: true }),
  };
}

test('two API formats exchange a file-only message and a quoted image across origins', async ({
  page,
  browser,
  browserName,
  baseURL,
}, testInfo) => {
  const peer = await browser.newContext({ baseURL });
  const receiver = await peer.newPage();
  const visitor = controls(page);
  const agent = controls(receiver);
  const room = `/?view=http&room=content-${browserName}-${testInfo.repeatEachIndex}`;
  const checkVisitor = await checkCookieIsolation(page);
  const checkAgent = await checkCookieIsolation(receiver);
  await page.goto(room);
  await receiver.goto(room + '&identity=agent&format=alternate');
  await visitor.picker.setInputFiles(note);
  await expect(visitor.ready).toBeVisible();
  await visitor.button('Send').click();
  const open = agent.log.getByRole('link', { name: 'Open route.txt' });
  await expect(open).toHaveAttribute('href', /^blob:/);
  expect(
    await open.evaluate(async (link: HTMLAnchorElement) =>
      (await fetch(link.href)).text(),
    ),
  ).toBe('Central Station');

  await agent.reply('route.txt').click();
  await agent.field.fill('Collection point');
  await receiver.getByLabel('Upload handler').selectOption('custom');
  await receiver.getByLabel('Fail next upload').check();
  await agent.picker.setInputFiles(image);
  await expect(agent.button('Send')).toBeDisabled();
  await expect(agent.field).toHaveValue('Collection point');
  await expect(agent.button('Cancel reply')).toBeVisible();
  await agent.button('Retry upload').click();
  await expect(agent.ready).toBeVisible();
  await agent.button('Send').click();
  const reply = visitor.rows.filter({ hasText: 'Collection point' });
  await expect(
    reply.getByRole('link', { name: 'Open image.png' }),
  ).toHaveAttribute('href', /^blob:/);
  await expect(reply.getByRole('img', { name: 'image.png' })).toHaveJSProperty(
    'naturalWidth',
    1,
  );
  await expect(visitor.button('Go to original message')).toContainText(
    'route.txt',
  );
  await visitor.button('Go to original message').click();
  await expect(
    visitor.rows.filter({
      has: page.getByRole('link', { name: 'Open route.txt' }),
    }),
  ).toBeFocused();
  await test.step('deliver a captionless album and retry one upload', async () => {
    const pdf = {
      name: 'Itinerary.pdf',
      mimeType: 'application/octet-stream',
      buffer: Buffer.from('%PDF-1.7\n1 0 obj\n<<>>\nendobj\n%%EOF'),
    };
    await page.getByLabel('Fail next upload').check();
    await visitor.picker.setInputFiles([image, pdf, image, image]);
    await expect(visitor.button('Send')).toBeDisabled();
    await page.getByRole('button', { name: /Retry upload/ }).click();
    await visitor.button('Send').click();
    const row = agent.rows.last();
    // Each asset arrives separately. The mosaic can move the download link
    // between pointer down and up while its images finish decoding.
    const tiles = row.locator('.rg-message__media_album img');
    await expect(tiles).toHaveCount(3);
    await tiles.evaluateAll((images) =>
      Promise.all(images.map((img) => (img as HTMLImageElement).decode())),
    );
    const link = row.getByRole('link', { name: 'Download Itinerary.pdf' });
    await expect(link).toHaveAttribute('href', /^blob:/);
    await link.focus();
    const [download] = await Promise.all([
      receiver.waitForEvent('download'),
      receiver.keyboard.press('Enter'),
    ]);
    expect(download.suggestedFilename()).toBe(pdf.name);
    expect(await readFile(await download.path())).toEqual(pdf.buffer);
    await receiver.reload();
    await expect(row.locator('.rg-message__media_album img')).toHaveCount(3);
  });
  await test.step('follow the full four-photo mosaic through delayed downloads', async () => {
    const held = await holdResponse(page, download);
    await visitor.picker.setInputFiles([image, image, image, image]);
    await expect(visitor.ready).toHaveCount(4);
    await visitor.button('Send').click();
    await held.ready;
    held.release();
    const images = visitor.rows.last().locator('.rg-message__media_album img');
    await expect(images).toHaveCount(4);
    await images.evaluateAll((nodes) =>
      Promise.all(nodes.map((node) => (node as HTMLImageElement).decode())),
    );
    await expect
      .poll(() =>
        visitor.log.evaluate(
          (node) => node.scrollHeight - node.clientHeight - node.scrollTop,
        ),
      )
      .toBeLessThanOrEqual(1);
  });
  await checkVisitor();
  await checkAgent();
  await peer.close();
});

test('selection, removal, replacement and drafts stay scoped to the agent conversation', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/?view=http&identity=agent&room=select-' + browserName);
  const view = controls(page);
  const dialogs = page.getByRole('list', { name: 'Conversations' });
  await view.field.fill('Keep this');
  await view.reply('Central Station.').click();
  await view.picker.setInputFiles({
    ...note,
    buffer: Buffer.alloc(10 * 1024 * 1024 + 1),
  });
  await expect(page.getByText(/File too large/)).toBeVisible();
  await expect(view.button('Retry upload')).toHaveCount(0);
  await expect(view.button('Send')).toBeDisabled();
  await view.button('Remove attachment').click();
  await view.picker.setInputFiles(note);
  await expect(view.ready).toBeVisible();
  await view.button('Remove attachment').click();

  const first = await holdUpload(page);
  await view.picker.setInputFiles(note);
  await first.ready;
  await expect(view.button('Send')).toBeDisabled();
  await view.button('Remove attachment').click();
  await view.picker.setInputFiles(image);
  first.release();
  await expect(view.ready).toBeVisible();
  await expect(page.getByText('station.png', { exact: true })).toBeVisible();
  const panel = page.getByRole('region', { name: 'Chat', exact: true });
  expect(
    await panel.evaluate((node) => node.scrollWidth - node.clientWidth),
  ).toBeLessThanOrEqual(1);

  await view.button('Remove attachment').click();
  const second = await holdUpload(page);
  await view.picker.setInputFiles(note);
  await second.ready;
  await view.button('Back').click();
  await dialogs.getByRole('button', { name: /Guest/ }).click();
  second.release();
  await expect(view.field).toHaveValue('');
  await expect(view.button('Cancel reply')).toHaveCount(0);
  await expect(view.ready).toHaveCount(0);
  await view.field.fill('Guest only');
  await view.button('Back').click();
  await dialogs.getByRole('button', { name: /Alex Morgan/ }).click();
  await expect(view.ready).toBeVisible();
  await expect(page.getByText('route.txt', { exact: true })).toBeVisible();
  await expect(view.field).toHaveValue('Keep this');
  await view.button('Cancel reply').click();
  await view.button('Remove attachment').click();
  await page.getByLabel('Upload handler').selectOption('off');
  await expect(view.button('Attach file')).toHaveCount(0);
  await expect(view.picker).toHaveCount(0);
  await expect(view.button('Send')).toBeEnabled();
});

test('confirmed local keys, retry, deletion and a new draft stay independent', async ({
  page,
  browserName,
}) => {
  const view = controls(page);
  await page.goto('/?view=http&room=reply-' + browserName);
  await view.send('My pickup');
  await view.reply('My pickup').click();
  await page.getByLabel('Next send').selectOption('reject');
  await view.send('Another day');
  await view.field.fill('Keep separate');
  await view.retry.click();
  const reply = view.rows.filter({ hasText: 'Another day' });
  await expect(
    reply.getByRole('button', { name: 'Reply', exact: true }),
  ).toBeVisible();
  await expect(view.button('Go to original message')).toContainText(
    'My pickup',
  );
  await expect(view.field).toHaveValue('Keep separate');
  await view.reply('My pickup').click();
  await view.button('Delete original').click();
  await expect(reply).toContainText('Original message unavailable');
  await expect(view.log).not.toContainText('My pickup');
  await expect(view.button('Send')).toBeDisabled();
  await view.button('Cancel reply').click();
  await expect(view.field).toHaveValue('Keep separate');
  await page.reload();
  await expect(reply).toContainText('Original message unavailable');
  await expect(view.log).not.toContainText('My pickup');
});

test('a quote works before the original page loads and a file denial stays local', async ({
  page,
  browserName,
}) => {
  const room = 'quoted-older-' + browserName;
  const session = await page.request.post(api + '/session', {
    headers: { Authorization: 'Bearer demo-agent' },
    data: { widgetId: room },
  });
  const headers = { Authorization: 'Bearer ' + (await session.json()).token };
  const path = api + '/dialogs/a';
  const file = await page.request.post(path + '/attachments', {
    headers,
    multipart: { file: note },
  });
  const reply = await page.request.post(path + '/messages', {
    headers,
    data: {
      clientId: 'earlier',
      text: 'Start here',
      attachmentId: (await file.json()).id,
      replyToId: 'm-1',
    },
  });
  expect(reply.ok()).toBe(true);
  const pending = await holdResponse(page, download);
  await page.route(download, (route) =>
    route.fallback({
      headers: { ...route.request().headers(), 'X-Demo-Failure': 'resource' },
    }),
  );
  await page.goto('/?view=http&room=' + room);
  const view = controls(page);
  await pending.ready;
  await view.field.fill('In progress');
  const denied = page.waitForResponse(
    (response) => download.test(response.url()) && response.status() === 403,
  );
  pending.release();
  await denied;
  await expect(view.log).toContainText('File unavailable');
  await expect(view.rows).toHaveCount(30);
  await expect(view.button('Go to original message')).toContainText(
    'order #2472',
  );
  const older = await holdResponse(page, /\/dialogs\/a\/messages\?/);
  await view.button('Go to original message').click();
  await older.ready;
  await view.field.fill('Keep typing');
  older.release();
  await expect(view.rows).toHaveCount(91);
  await expect(view.field).toBeFocused();
  await page.keyboard.type(' here');
  await expect(view.field).toHaveValue('Keep typing here');
  await view.button('Go to original message').click();
  await expect(view.rows.first()).toHaveAttribute(
    'data-message-id',
    'remote-m-1',
  );
  await expect(view.rows.first()).toBeFocused();
  await expect(view.log.getByRole('link')).toHaveCount(0);
  await expect(view.field).toHaveValue('Keep typing here');
});
