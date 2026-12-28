import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { build } from 'vite';

async function compileEntry(filename) {
  const bundle = await build({
    configFile: false,
    logLevel: 'error',
    build: {
      write: false,
      rollupOptions: {
        input: join(import.meta.dirname, filename),
        preserveEntrySignatures: 'strict',
        external: [/^react(?:-dom)?(?:\/|$)/],
        output: { format: 'es', inlineDynamicImports: true },
      },
    },
  });

  return bundle.output[0];
}

export async function checkSizes() {
  const entry = await compileEntry('conversation.mjs');
  const input = await compileEntry('input.mjs');

  assert.deepEqual(input.exports, ['ChatInput']);
  assert.deepEqual(entry.exports.sort(), [
    'ChatContainer',
    'ChatHeader',
    'ChatInput',
    'MessageList',
  ]);
  const sizes = [
    ['ChatInput', Buffer.from(input.code), 10],
    ['conversation', Buffer.from(entry.code), 35],
    ['styles.css', readFileSync('dist/styles.css'), 12],
    ['widget.js', readFileSync('dist/widget.js'), 110],
  ].map(([name, data, limit]) => ({
    name,
    bytes: data.length,
    gzip: gzipSync(data).length,
    budget: limit * 1024,
  }));

  console.table(sizes);

  for (const { name, gzip, budget } of sizes)
    assert(gzip <= budget, name + ' exceeds its gzip budget');
}

export async function checkTeardown(browser) {
  const page = await browser.newPage();
  const errors = [];

  page.on('pageerror', (error) => errors.push(error));
  const session = await page.context().newCDPSession(page);

  await page.setContent('<!doctype html><body></body>');
  await page.evaluate(
    (code) => {
      const script = globalThis.document.createElement('script');

      script.dataset.auto = 'false';
      script.textContent = code;
      globalThis.document.body.append(script);
    },
    readFileSync('dist/widget.js', 'utf8'),
  );

  const samples = [];

  for (const cycles of [10, 30, 60]) {
    // Stay on a single page so navigation cannot mask a retained instance.
    await page.evaluate(
      async (n) => {
        const registry = globalThis.ReglyphChats;
        const frame = () =>
          new Promise((resolve) => globalThis.requestAnimationFrame(resolve));
        let disposed = 0;
        const adapter = {
          idempotentSend: false,
          openSession: async () => ({ viewerId: 'v', dialogId: 'd' }),
          history: async () => ({ items: [], before: null, after: '0' }),
          changes: async () => ({ items: [], after: '0' }),
          send: async () => {
            throw new Error('Unexpected send');
          },
          dispose: () => disposed++,
        };

        for (let i = 0; i < n; i++) {
          const handle = registry.mount({ widgetId: 'support', adapter });

          handle.open();
          const host = globalThis.document.querySelector('[data-rg-widget]');
          const ready = () =>
            host?.shadowRoot.querySelector('[part=input]:enabled');

          for (let frameIndex = 0; frameIndex < 60 && !ready(); frameIndex++)
            await frame();

          if (!ready()) throw new Error('Widget did not connect');

          handle.close();
          handle.destroy();

          if (registry.get('support') || host.isConnected || disposed !== i + 1)
            throw new Error('Incomplete widget teardown');
        }

        await frame();
        await frame();
      },
      cycles - (samples.at(-1)?.cycles ?? 0),
    );
    await session.send('HeapProfiler.collectGarbage');
    const { usedSize } = await session.send('Runtime.getHeapUsage');
    const { documents, nodes, jsEventListeners } = await session.send(
      'Memory.getDOMCounters',
    );

    samples.push({ cycles, usedSize, documents, nodes, jsEventListeners });
  }

  console.log('After widget teardown and GC, bytes and DOM counts');
  console.table(samples);
  const [first, , last] = samples;

  assert.equal(last.documents, first.documents);
  assert(last.nodes <= first.nodes + 10, 'Detached widget nodes accumulated');
  assert(
    last.jsEventListeners <= first.jsEventListeners + 5,
    'Widget listeners accumulated',
  );
  assert.deepEqual(errors, []);
  await page.close();
}
