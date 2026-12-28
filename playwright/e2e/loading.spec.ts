import { expect, test } from '@playwright/test';

test('a slow editor does not move the preview or controls', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  let release!: () => void;
  const ready = new Promise<void>((resolve) => {
    release = resolve;
  });

  await page.route('**/assets/LiveEditor-*.js', async (route) => {
    await ready;
    await route.continue();
  });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  const demo = page.getByRole('region', { name: 'Support', exact: true });
  const draft = demo.getByRole('textbox', { name: 'Message', exact: true });
  const loading = demo.getByText('Loading editor…');

  await expect(loading).toBeVisible();
  await draft.fill('Still here');
  await page.evaluate(() => document.fonts.ready);

  const layout = async () => {
    const positions = [];

    for (const [width, height] of [
      [320, 680],
      [1440, 900],
    ]) {
      await page.setViewportSize({ width, height });
      await expect(draft).toBeInViewport({ ratio: 1 });
      const preview = await demo.locator('.preview').boundingBox();
      const controls = await demo.locator('.inspector').boundingBox();
      const editor = await demo.locator('.live-editor').boundingBox();

      if (width === 320) {
        expect(controls!.y).toBeGreaterThan(preview!.y);
        expect(editor!.y).toBeGreaterThan(controls!.y);
      } else {
        expect(controls!.y).toBe(preview!.y);
      }

      positions.push({ preview, controls, editor });
    }

    return positions;
  };
  const before = await layout();

  release();
  await expect(demo.getByRole('textbox', { name: 'JSX editor' })).toBeVisible();
  await expect(draft).toHaveValue('Still here');
  expect(await layout()).toEqual(before);
});

test('history restores visited examples, keeps the query and skips unused editors', async ({
  page,
}) => {
  const requests: string[] = [];

  page.on('request', (request) => requests.push(request.url()));
  await page.goto('/?view=performance&room=sample');
  await expect(page.getByRole('progressbar')).toBeVisible();
  expect(requests.some((url) => /\/(LiveEditor|SourceViewer)-/.test(url))).toBe(
    false,
  );
  const direct = page.getByRole('button', { name: 'Direct chat', exact: true });

  await direct.click();
  await expect(page).toHaveURL(/\?view=direct&room=sample$/);
  const draft = page.getByRole('textbox', { name: 'Message', exact: true });

  await draft.fill('Unsent');
  await page.goBack();
  await expect(page.getByRole('progressbar')).toBeVisible();
  await page.goForward();
  await expect(direct).toHaveAttribute('aria-pressed', 'true');
  await expect(draft).toHaveValue('Unsent');
});

test('mobile Compare keeps both previews together and returns from each set of controls', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?view=compare');
  const support = page.getByRole('region', { name: 'Support', exact: true });
  const direct = page.getByRole('region', { name: 'Direct chat', exact: true });

  await expect(direct.locator('.preview')).toBeInViewport();
  await expect(support.locator('.preview')).toHaveCSS('animation-name', 'none');

  for (const demo of [support, direct]) {
    for (const [name, selector] of [
      ['Customize', '.inspector'],
      ['Edit code', '.live-editor'],
    ]) {
      await demo.getByRole('button', { name, exact: true }).click();
      const panel = demo.locator(selector);

      await expect(panel).toBeFocused();
      await expect(panel).toBeInViewport({ ratio: 0.95 });
      await panel.getByRole('button', { name: 'Back to preview' }).click();
      await expect(demo.locator('.preview')).toBeFocused();
      await expect(demo.locator('.preview')).toBeInViewport({ ratio: 0.95 });
    }
  }
});

test('Compare keeps the selected tools and both previews visible together on laptops', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?view=compare');
  const support = page.getByRole('region', { name: 'Support', exact: true });
  const direct = page.getByRole('region', { name: 'Direct chat', exact: true });

  for (const [width, height] of [
    [801, 720],
    [1024, 768],
    [1366, 768],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height });

    for (const [name, selector] of [
      ['Edit code', '.live-editor'],
      ['Customize', '.inspector'],
    ]) {
      await direct.getByRole('button', { name, exact: true }).click();
      await expect(direct.locator(selector)).toBeFocused();

      for (const demo of [support, direct]) {
        await expect(demo.locator('.preview')).toBeInViewport({ ratio: 0.99 });
        await expect(demo.locator(selector)).toBeInViewport({ ratio: 0.99 });
      }
    }
  }
});

test('short laptop displays keep the composer and side-by-side editor in view', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto('/?view=chats');
  const field = page.getByRole('textbox', { name: 'Message', exact: true });

  await expect(field).toBeInViewport({ ratio: 1 });
  await page.setViewportSize({ width: 920, height: 768 });
  await expect(field).toBeInViewport({ ratio: 1 });
  await page.getByRole('button', { name: 'Customize', exact: true }).click();
  await expect(
    page.getByRole('group', { name: 'Customize', exact: true }),
  ).toBeFocused();
  await page
    .locator('.inspector:visible')
    .getByRole('button', { name: 'Back to preview' })
    .click();
  await page.getByRole('button', { name: 'Support', exact: true }).click();
  await expect(field).toBeInViewport({ ratio: 1 });
  await page.getByRole('button', { name: 'Edit code', exact: true }).click();
  const editor = page.getByRole('group', { name: 'Support editor' });

  await expect(editor).toBeFocused();
  await expect(editor).toBeInViewport({ ratio: 0.95 });
  await expect(field).toBeInViewport({ ratio: 1 });
});

test('a failed source download leaves the conversation usable', async ({
  page,
}) => {
  await page.route('**/assets/SourceViewer-*.js', (route) => route.abort());
  await page.goto('/');
  const draft = page.getByRole('textbox', { name: 'Message', exact: true });

  await draft.fill('Keep this');
  await page.getByRole('button', { name: 'View source' }).click();
  await expect(page.getByRole('alert')).toContainText('source file');
  await page.keyboard.press('Escape');
  await expect(draft).toHaveValue('Keep this');
  await draft.press('Enter');
  await expect(page.getByRole('log')).toContainText('Keep this');
});
