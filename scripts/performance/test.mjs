import assert from 'node:assert/strict';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { build } from 'vite';
import { checkSizes, checkTeardown } from './distribution.mjs';

async function typingTrial(page, virtualize) {
  await page.evaluate((mode) => globalThis.startTyping(mode), virtualize);
  const field = page.getByRole('textbox');

  await field.focus();
  await field.evaluate((node) => {
    node.addEventListener('input', (event) => {
      // Use the browser clock at both ends, excluding the Playwright round trip.
      node.nextFrame = new Promise((resolve) => {
        globalThis.requestAnimationFrame(() => {
          void node.offsetHeight;
          resolve({
            value: node.value,
            ms: performance.now() - event.timeStamp,
          });
        });
      });
    });
  });
  const samples = [];

  for (let i = 1; i <= 30; i++) {
    await page.keyboard.insertText('x');
    const { value, ms } = await field.evaluate((node) => node.nextFrame);

    assert.equal(value, 'x'.repeat(i));
    samples.push(ms);
  }

  await page.locator('[data-message-id="m519"]').waitFor();
  samples.sort((a, b) => a - b);

  return samples[Math.ceil(samples.length * 0.95) - 1].toFixed(1);
}

// Use the distribution bundle and React's production renderer. Enforce work
// counts in CI and publish timings for comparison on the same machine.
await checkSizes();
const result = await build({
  configFile: false,
  logLevel: 'error',
  build: {
    write: false,
    rollupOptions: {
      input: join(import.meta.dirname, 'bench.jsx'),
      output: { format: 'iife', inlineDynamicImports: true },
    },
  },
});
const channel = process.argv.includes('--chrome') ? 'chrome' : undefined;
const browser = await chromium.launch({ channel });

try {
  const page = await browser.newPage({
    viewport: { width: 740, height: 720 },
    locale: 'en-GB',
    timezoneId: 'UTC',
  });
  const errors = [];

  page.on('pageerror', (error) => errors.push(error));
  await page.setContent('<!DOCTYPE html><body style="margin:0"><main></main>');
  await page.addStyleTag({ path: 'dist/styles.css' });
  await page.addScriptTag({ content: result.output[0].code });

  for (const virtualize of [true, false]) {
    const pending = await page.evaluate(
      (mode) => globalThis.pendingReply(mode),
      virtualize,
    );
    const count = virtualize ? 5000 : 3001;

    console.log(
      'Select, send and confirm a reply in a',
      count,
      'row history',
      pending,
    );
    assert.deepEqual(pending.sends, [
      { text: 'Ready', replyToId: 'm' + (count - 1) },
    ]);
    assert.equal(pending.confirmed, true);
    assert.equal(pending.draft, '');

    if (virtualize)
      assert(pending.afterReceipt > 0 && pending.afterReceipt <= 96);
    else assert.equal(pending.afterReceipt, count + 1);

    assert.equal(pending.bodies, 0);

    if (virtualize) assert(pending.mounted > 0 && pending.mounted <= 96);
    else assert.equal(pending.mounted, 3001);

    assert.equal(pending.locked, pending.mounted);
    assert.equal(pending.enabled, pending.mounted);
    assert.equal(pending.changes, pending.mounted * 2);
  }

  const medians = [];

  for (const kind of ['history', 'virtual', 'inbox']) {
    const n = kind === 'inbox' ? 1000 : 3000;

    await page.evaluate((kind) => globalThis.measure(100, 2, kind), kind);
    const { elements, counts, median } = await page.evaluate(
      ([n, kind]) => globalThis.measure(n, 5, kind),
      [n, kind],
    );

    medians.push({ kind, n, elements, ...median });
    console.log(kind, counts);

    if (kind === 'inbox') {
      assert.equal(counts.sameItems, 0);
      assert.equal(counts.select, 2);
    } else {
      assert.equal(counts.draftStable, 0);
      assert.equal(counts.receipt, 1);
      assert.equal(counts.append, 1);
      assert(
        counts.rowBounds <= 16,
        'Reading the scroll anchor must not scan the history',
      );

      if (kind === 'virtual') {
        assert(counts.mount <= 96);
        assert(elements < 1500);
      }
    }
  }

  assert.deepEqual(errors, []);
  console.log('Median milliseconds,', channel ?? 'Chromium', browser.version());
  console.table(medians);

  for (const virtualize of [false, true]) {
    await typingTrial(page, virtualize);
    const trials = [];

    for (let i = 0; i < 3; i++)
      trials.push(await typingTrial(page, virtualize));

    console.log(
      'Input to next frame p95 (ms),',
      virtualize ? 'virtual:' : 'history:',
      trials.join(', '),
    );
  }

  assert.deepEqual(errors, []);
  await page.close();
  await checkTeardown(browser);
} finally {
  await browser.close();
}
