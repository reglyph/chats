import { expect, test } from '@playwright/test';
import { chat, checkCookieIsolation, pauseEvents, write } from '../e2e/chat';

const photo = {
  name: 'pickup.png',
  mimeType: 'image/png',
  buffer: Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
    'base64',
  ),
};

test('packed script and React agent exchange files and quotes with two isolated visitors', async ({
  page,
  browser,
  browserName,
  baseURL,
}, info) => {
  const room = 'm5-' + browserName + '-' + info.repeatEachIndex;
  const peer = await browser.newContext({ baseURL });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  const checkCookies = await checkCookieIsolation(page);
  try {
    const agent = await peer.newPage();
    const support = chat(agent);
    const visitor = chat(page);
    const launcher = page.locator('[part=launcher]');
    const inbox = (name: string) =>
      agent.getByRole('button', { name: new RegExp(name) });
    await agent.goto('/?view=http&identity=agent&room=' + room);
    await inbox('Guest').click();
    await support.field.fill('Keep this agent draft');
    await inbox('Alex Morgan').click();

    for (const guest of [false, true]) {
      const file = guest ? 'guest-upload.png' : photo.name;
      const question = guest
        ? 'Where do I collect this?'
        : 'Can I pick up this order?';
      const reply = guest ? 'At the guest desk.' : 'Yes, at Central Station.';
      await page.goto(
        '/plain-html/' + (guest ? 'manual.html' : '') + '?room=' + room,
      );
      await expect(launcher).toHaveAccessibleName(
        guest ? 'Ask support' : 'Open support',
      );
      await launcher.click();
      await expect(visitor.field).toBeEnabled();
      if (guest) {
        await expect(visitor.rows).toHaveCount(0);
        await inbox('Guest').click();
        await expect(support.field).toHaveValue('Keep this agent draft');
        await support.field.clear();
      }
      await visitor.field.fill(question);
      await page.locator('input[type=file]').setInputFiles(photo);
      await expect(page.getByText('Ready to send')).toBeVisible();
      await page.locator('[part=send]').click();
      const incoming = support.rows.filter({ hasText: question });
      await expect(incoming.getByRole('img', { name: file })).toHaveJSProperty(
        'naturalWidth',
        1,
      );
      const image = page.getByRole('link', { name: 'Open ' + file });
      await image.click();
      const popup = page.getByRole('dialog', { name: file });
      await expect(popup).toBeFocused();
      expect(
        await popup.evaluate(
          (node) => node.getRootNode() instanceof ShadowRoot,
        ),
      ).toBe(true);
      await page.keyboard.press('Escape');
      await expect(image).toBeFocused();
      await visitor.field.fill('My draft');
      await visitor.field.press('Escape');
      await expect(launcher).toBeFocused();
      await incoming
        .getByRole('button', { name: 'Reply', exact: true })
        .click();
      await support.send(reply);
      await expect(launcher).toHaveAccessibleName(/1 unread message/);
      await expect(support.rows.last()).not.toContainText('Seen');
      await page.setViewportSize({ width: 320, height: 640 });
      await launcher.click();
      await expect(visitor.field).toHaveValue('My draft');
      await expect(visitor.field).toBeInViewport();
      await expect(support.rows.last()).toContainText('Seen');
      await expect(visitor.log).toContainText(reply);
      const quote = visitor.log.getByRole('button', {
        name: 'Go to original message',
      });
      await expect(quote).toContainText(question);
      await quote.click();
      await expect(visitor.rows.filter({ has: image })).toBeFocused();
      expect(
        await page
          .locator('[part=panel]')
          .evaluate((node) => node.scrollWidth - node.clientWidth),
      ).toBeLessThanOrEqual(1);
      await page.reload();
      await launcher.click();
      await expect(visitor.log).toContainText(reply);
      await expect(quote).toContainText(question);
      await expect(visitor.field).toHaveValue('');
      if (guest) {
        await expect(visitor.log).not.toContainText('Central Station');
        await expect(visitor.rows).toHaveCount(2);
      }
    }
    await page.goto('/plain-html/?room=' + room);
    await launcher.click();
    await expect(visitor.log).toContainText('Yes, at Central Station.');
    await expect(visitor.log).not.toContainText('At the guest desk.');
    await checkCookies();
    expect(errors).toEqual([]);
  } finally {
    await peer.close();
  }
});

test('retrying a lost confirmation reuses the upload and key, preserving the next draft', async ({
  page,
  browserName,
}) => {
  const visitor = chat(page);
  const resume = await pauseEvents(page);
  const writes: string[] = [];
  let uploads = 0;
  page.on('request', (request) => {
    if (request.method() !== 'POST') return;
    if (write.test(request.url())) writes.push(request.postData()!);
    if (request.url().endsWith('/attachments')) uploads++;
  });
  await page.route(
    write,
    (route) =>
      route.continue({
        headers: { ...route.request().headers(), 'x-demo-failure': 'drop' },
      }),
    { times: 1 },
  );
  await page.goto('/plain-html/?room=retry-' + browserName);
  await page.locator('[part=launcher]').click();
  await page.locator('input[type=file]').setInputFiles(photo);
  await expect(page.getByText('Ready to send')).toBeVisible();
  await visitor.send('Lost confirmation');
  await expect(visitor.rows.last()).toContainText('Confirmation pending');
  await visitor.field.fill('Keep this draft');
  await visitor.retry.click();
  await expect(visitor.rows.last()).toContainText('Sent');
  resume();
  expect(uploads).toBe(1);
  expect(writes).toHaveLength(2);
  expect(writes[0]).toBe(writes[1]);
  await expect(visitor.field).toHaveValue('Keep this draft');
  await page.reload();
  await page.locator('[part=launcher]').click();
  await expect(
    visitor.rows.filter({ hasText: 'Lost confirmation' }),
  ).toHaveCount(1);
  await expect(visitor.log.getByRole('img', { name: photo.name })).toHaveCount(
    1,
  );
});
