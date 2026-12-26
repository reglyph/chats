import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { npm, testArchive } from './archive.mjs';
import { join, resolve } from 'node:path';
import { expect } from '@playwright/test';
import { chromium } from 'playwright';
import { build as viteBuild, preview } from 'vite';
import { gzipSync } from 'node:zlib';

const root = resolve(import.meta.dirname, '../..');
const { packages } = JSON.parse(readFileSync(join(root, 'package-lock.json')));
const reactTypes = {
  '18.3.1': { '@types/react': '18.3.27', '@types/react-dom': '18.3.7' },
  '19.1.0': { '@types/react': '19.1.0', '@types/react-dom': '19.1.0' },
};
const choice = process.argv[2];
const legacy = choice === '--legacy';
assert(
  process.argv.length <= 3 &&
    (!choice || legacy || Object.hasOwn(reactTypes, choice)),
  'Usage: npm run test:package -- [18.3.1 | 19.1.0 | --legacy]',
);

async function checkTreeShaking(dir) {
  const entry = join(dir, 'avatar-only.js');
  writeFileSync(
    entry,
    "import { Avatar } from '@reglyph/chats'; globalThis.Example = Avatar;",
  );
  const result = await viteBuild({
    root: dir,
    configFile: false,
    logLevel: 'error',
    build: {
      write: false,
      rollupOptions: {
        input: entry,
        external: [/^react(?:-dom)?(?:\/|$)/, '@bem-react/classname'],
      },
    },
  });
  const chunks = result.output.filter((file) => file.type === 'chunk');
  const code = chunks.map((file) => file.code).join('\n');
  assert.match(code, /Example/);
  assert.doesNotMatch(
    code,
    /Load older messages|Drop files here|Search conversations/,
  );
  const bytes = gzipSync(code).length;
  assert(
    bytes < 2048,
    'Avatar-only import exceeds 2 KiB gzip, check unused code elimination',
  );
  console.log('Avatar only (minified, gzip, external peers):', bytes, 'bytes');
}

function install(dir, version, library) {
  mkdirSync(dir);
  const dependencies = {
    '@reglyph/chats': library,
    'react': version,
    'react-dom': version,
    ...reactTypes[version],
    'typescript': packages['node_modules/typescript'].version,
    'vite': packages['node_modules/vite'].version,
  };
  const manifest = join(dir, 'package.json');
  writeFileSync(
    manifest,
    JSON.stringify({ private: true, type: 'module', dependencies }),
  );
  npm(
    dir,
    'install',
    '--ignore-scripts',
    '--prefer-offline',
    '--no-fund',
    '--no-audit',
  );

  const host = createRequire(manifest);
  if (!legacy) {
    assert.deepEqual(
      readFileSync(host.resolve('@reglyph/chats/widget.js')),
      readFileSync(join(root, 'dist/widget.js')),
      'The script installed from the archive must match the browser-tested build',
    );
  }
  const ui = createRequire(
    join(dir, 'node_modules/@reglyph/chats/package.json'),
  );
  for (const peer of ['react', 'react-dom', 'react/jsx-runtime']) {
    assert.equal(ui.resolve(peer), host.resolve(peer), 'Duplicate ' + peer);
  }
}

function build(dir) {
  const page = (entry) =>
    `<!doctype html><div id="root"></div><script type="module" src="/${entry}.tsx"></script>`;
  // Both versions run identical JSX. Only the local build needs explicit CSS.
  const original = readFileSync(
    join(import.meta.dirname, 'legacy.tsx'),
    'utf8',
  );
  const styles = legacy ? '' : "import '@reglyph/chats/styles.css';\n";
  writeFileSync(join(dir, 'legacy.tsx'), styles + original);
  writeFileSync(join(dir, 'index.html'), page('legacy'));
  if (!legacy) {
    // Compile the example that actually shipped, so copy/paste mistakes in
    // the public README fail the same checks as the larger consumer fixture.
    const readme = readFileSync(
      join(dir, 'node_modules/@reglyph/chats/README.md'),
      'utf8',
    );
    const quickStart = readme.match(/```tsx\r?\n([\s\S]*?)\r?\n```/);
    assert(quickStart, 'Missing the README React example');
    const demo = readFileSync(
      join(root, 'examples/tanstack-ws/QuickChat.tsx'),
      'utf8',
    );
    assert.equal(
      quickStart[1].replaceAll('\r\n', '\n').trim(),
      demo.replaceAll('\r\n', '\n').trim(),
      'Keep the README aligned with the running HTTP demo',
    );
    writeFileSync(join(dir, 'Chat.tsx'), quickStart[1]);
    const supportGuide = readFileSync(
      join(root, 'website/src/content/docs/guides/support-widget.md'),
      'utf8',
    );
    const help = supportGuide.match(
      /```tsx title="Help\.tsx"\r?\n([\s\S]*?)\r?\n```/,
    );
    assert(help, 'Missing the support widget example');
    writeFileSync(join(dir, 'Help.tsx'), help[1]);
    const guide = readFileSync(
      join(root, 'website/src/content/docs/guides/connecting-your-api.md'),
      'utf8',
    );
    const mapper = guide.match(
      /```ts title="toRow\.ts"\r?\n([\s\S]*?)\r?\n```/,
    );
    assert(mapper, 'Missing the guide’s public API example');
    writeFileSync(join(dir, 'toRow.ts'), mapper[1]);
    const sender = guide.match(
      /```ts title="sendMessage\.ts"\r?\n([\s\S]*?)\r?\n```/,
    );
    assert(sender, 'Missing the guide’s HTTP send example');
    writeFileSync(join(dir, 'sendMessage.ts'), sender[1]);
    copyFileSync(
      join(import.meta.dirname, 'quick.tsx'),
      join(dir, 'quick.tsx'),
    );
    writeFileSync(join(dir, 'quick.html'), page('quick'));
    copyFileSync(
      join(import.meta.dirname, 'consumer.tsx'),
      join(dir, 'consumer.tsx'),
    );
    copyFileSync(
      join(import.meta.dirname, 'widget.ts'),
      join(dir, 'widget.ts'),
    );
    writeFileSync(join(dir, 'consumer.html'), page('consumer'));
    writeFileSync(
      join(dir, 'vite.config.mjs'),
      "export default { build: { rollupOptions: { input: ['index.html', 'consumer.html', 'quick.html'] } } };",
    );
  }
  const compilerOptions = {
    module: 'ESNext',
    moduleResolution: 'bundler',
    target: 'ES2022',
    jsx: 'react-jsx',
    types: ['vite/client'],
    strict: true,
    noEmit: true,
    allowImportingTsExtensions: legacy,
  };
  writeFileSync(
    join(dir, 'tsconfig.json'),
    JSON.stringify({ compilerOptions }),
  );

  // Run the consumer's tools without access to the repository's aliases.
  const run = (...args) =>
    execFileSync(process.execPath, args, { cwd: dir, stdio: 'inherit' });
  run('node_modules/typescript/bin/tsc');
  if (!legacy) {
    run(
      'node_modules/typescript/bin/tsc',
      '--module',
      'NodeNext',
      '--moduleResolution',
      'NodeNext',
      '--types',
      'react,react-dom',
      '--noUncheckedSideEffectImports',
    );
  }
  run('node_modules/vite/bin/vite.js', 'build');
  if (!legacy) {
    copyFileSync(join(import.meta.dirname, 'ssr.mjs'), join(dir, 'ssr.mjs'));
    run('ssr.mjs');
  }
}

async function checkSupport(page) {
  const launcher = page.getByRole('button', {
    name: 'Open support',
    exact: true,
  });
  const panel = page.getByRole('dialog', { name: 'Support chat' });
  const host = page.getByRole('textbox', { name: 'Order reference' });
  const orderDraft = page
    .getByRole('region', { name: 'Orders' })
    .getByRole('textbox', { name: 'Message' });
  await orderDraft.fill('Unsent order note');
  await page
    .getByRole('button', { name: 'Open support, 2 unread messages' })
    .click();
  await expect(panel).toBeFocused();
  const minimize = page.getByRole('button', { name: 'Minimize support' });
  await expect(minimize).toHaveAttribute('aria-expanded', 'true');
  const team = panel.getByRole('group', { name: 'Support team' });
  await expect(team.getByRole('img', { name: 'Sam' })).toBeVisible();
  await expect(
    team.getByRole('img', { name: '1 more team member' }),
  ).toHaveText('+1');
  const draft = panel.getByRole('textbox', { name: 'Message' });
  await draft.fill('Can you help?');
  await host.click();
  await host.pressSequentially('A42');
  await host.press('Escape');
  await expect(host).toBeFocused();
  await expect(panel).toBeVisible();
  await draft.press('Escape');
  await expect(panel).toBeHidden();
  await expect(launcher).toBeFocused();
  await launcher.click();
  await expect(draft).toHaveValue('Can you help?');
  await draft.press('Enter');
  await expect(panel.getByRole('log').getByText('Can you help?')).toBeVisible();
  await minimize.click();
  await expect(launcher).toHaveAttribute('aria-expanded', 'false');
  await expect(host).toHaveValue('A42');
  await expect(orderDraft).toHaveValue('Unsent order note');
  await orderDraft.clear();
}

async function checkChats(page) {
  const inbox = page.getByRole('navigation', { name: 'Inbox' });
  const search = inbox.getByRole('searchbox', { name: 'Search conversations' });
  const list = inbox.getByRole('list', { name: 'Conversations' });
  const showOrders = list.getByRole('button', { name: 'Orders' });
  const showBilling = list.getByRole('button', { name: /Billing/ });
  const orders = page.getByRole('region', { name: 'Orders' });
  const billing = page.getByRole('region', { name: 'Billing' });
  await expect(orders.getByRole('heading', { name: 'Orders' })).toBeVisible();
  await expect(orders.getByRole('button', { name: 'Submit' })).toHaveText(
    'Submit',
  );
  await expect(orders).toHaveCSS('color-scheme', 'light');
  await expect(orders).toHaveCSS('--rg-accent', '#6748b8');

  await expect(orders.getByText('Order #42')).toBeVisible();
  await expect(orders.getByText('Order confirmed')).toHaveCount(0);
  const time = orders.locator('time[datetime="2026-01-02T03:04:00.000Z"]');
  await expect(time).toBeVisible();
  await expect(time).toHaveText(/\S/);
  await expect(orders.getByText('Delivered')).toBeVisible();

  const first = orders.getByRole('textbox', { name: 'Message' });
  const second = billing.getByRole('textbox', { name: 'Message' });
  await first.fill('Track my order');
  await search.fill('bill');
  await expect(showOrders).toHaveCount(0);
  await showBilling.click();
  await expect(showBilling).toHaveAttribute('aria-current', 'true');
  await expect(billing.getByText('Billing')).toBeVisible();
  await expect(billing).toHaveCSS('color-scheme', 'dark');
  await expect(billing).not.toHaveCSS('--rg-accent', '#6748b8');
  await expect(billing.getByText('Order confirmed')).toBeVisible();
  await expect(billing.locator('input[type=file]')).toHaveCount(0);
  await second.fill('Check my invoice');
  await inbox.getByRole('button', { name: 'Clear search' }).click();
  await showOrders.click();
  await expect(first).toHaveValue('Track my order');
  await first.press('Enter');
  await expect(orders.getByText('Track my order')).toBeVisible();
  await expect(first).toHaveValue('');
  await showBilling.click();
  await expect(second).toHaveValue('Check my invoice');
  await expect(billing.getByText('Track my order')).toHaveCount(0);
  await billing.getByRole('button', { name: 'Send' }).click();
  await expect(billing.getByText('Check my invoice')).toBeVisible();
  await expect(second).toHaveValue('');
  await showOrders.click();
  await expect(orders.getByText('Check my invoice')).toHaveCount(0);
  await orders.getByRole('button', { name: 'Reply' }).click();
  const picker = orders.locator('input[type=file]');
  await picker.setInputFiles({
    name: 'empty.txt',
    mimeType: 'text/plain',
    buffer: Buffer.alloc(0),
  });
  await expect(orders.getByRole('alert')).toContainText(
    'nonempty text receipt',
  );
  await expect(orders.getByRole('button', { name: 'Submit' })).toBeDisabled();
  await expect(
    orders.getByRole('button', { name: 'Cancel reply' }),
  ).toBeVisible();
  await picker.setInputFiles({
    name: 'receipt.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('42'),
  });
  await expect(
    orders.getByRole('status').filter({ hasText: 'Ready to send' }),
  ).toContainText('receipt.txt');
  await orders.getByRole('button', { name: 'Submit' }).click();
  const sent = orders.getByRole('log');
  await expect(sent.getByText('receipt.txt')).toBeVisible();
  await expect(sent.getByText('Alex')).toBeVisible();
  await orders.getByRole('button', { name: 'Clear history' }).click();
  await expect(sent).toHaveText('No messages yet');
  await showBilling.click();
  await expect(billing.getByText('Check my invoice')).toBeVisible();
}

async function checkBrowser(dir) {
  const server = await preview({
    root: dir,
    configFile: false,
    preview: { host: '127.0.0.1', port: 0 },
  });
  let browser;
  try {
    browser = await chromium.launch({
      executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    });
    const page = await browser.newPage();
    page.setDefaultTimeout(5000);
    const errors = [];
    const origin = new URL(server.resolvedUrls.local[0]).origin;
    await page.route('**/*', (route) => {
      const request = new URL(route.request().url());
      if (request.origin === origin) return route.continue();
      // The published 0.2.0 stylesheet still imports a remote font.
      if (!legacy) errors.push('Unexpected request to ' + request.origin);
      return route.abort();
    });
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(server.resolvedUrls.local[0]);
    assert.deepEqual(errors, []);
    for (const text of [
      'Alex',
      'Order ready?',
      'Support',
      'Yes, ready for pickup.',
    ]) {
      await expect(page.getByText(text, { exact: true })).toBeVisible();
    }
    if (!legacy) {
      await expect(page.locator('.order-message.rg-message')).toHaveCSS(
        'background-color',
        'rgb(243, 244, 246)',
      );
      await page.goto(origin + '/consumer.html');
      const image = page.getByRole('img', { name: 'Support' });
      const button = page.getByRole('button', { name: 'Toggle image' });
      await image.waitFor();
      await button.click();
      await image.waitFor({ state: 'detached' });
      await button.click();
      await image.waitFor();
      await image.evaluate((img) => img.decode());
      assert.equal(
        await image.evaluate(
          (img) => globalThis.getComputedStyle(img).borderRadius,
        ),
        '100%',
      );
      assert.equal(
        await page.evaluate(() => 'ReglyphChats' in globalThis),
        false,
      );
      await checkSupport(page);
      await checkChats(page);
      const saved = [];
      const drafts = [];
      await page.route(origin + '/api/messages', (route) => {
        const draft = route.request().postDataJSON();
        drafts.push(draft);
        // A fetch Promise resolves even when the server rejects the write.
        if (drafts.length === 1)
          return route.fulfill({ status: 409, json: {} });
        const original = saved.find((row) => row.id === draft.replyToId);
        const row = {
          id: String(saved.length + 1),
          type: 'outgoing',
          createdAt: new Date().toISOString(),
          text: draft.text,
          replyTo: original && {
            id: original.id,
            author: 'You',
            state: 'available',
            excerpt: original.text,
          },
        };
        saved.push(row);
        return route.fulfill({ status: 201, json: row });
      });
      await page.goto(origin + '/quick.html');
      const field = page.getByRole('textbox', { name: 'Message' });
      await expect(field).toHaveValue(/\S/);
      const firstMessage = await field.inputValue();
      await field.press('Enter');
      await expect(page.getByRole('alert')).toBeVisible();
      await expect(field).toHaveValue(firstMessage);
      await field.press('Enter');
      await expect(page.getByRole('log')).toContainText(firstMessage);
      await expect(field).toHaveValue('');
      await page.getByRole('button', { name: 'Reply', exact: true }).click();
      await expect(field).toBeFocused();
      await field.fill('My first message');
      await field.press('Enter');
      await expect(page.getByRole('log')).toContainText('My first message');
      await expect(
        page.getByRole('log').getByText(firstMessage, { exact: true }),
      ).toHaveCount(2);
      await expect(field).toHaveValue('');
      assert.deepEqual(drafts, [
        { text: firstMessage },
        { text: firstMessage },
        { text: 'My first message', replyToId: saved[0].id },
      ]);
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser?.close();
    await server.close();
  }
}

const workspace = mkdtempSync(join(tmpdir(), 'reglyph-consumer-'));
try {
  const library = legacy ? '0.2.0' : 'file:../' + testArchive(workspace);
  const versions = legacy
    ? ['19.1.0']
    : choice
      ? [choice]
      : Object.keys(reactTypes);
  for (const version of versions) {
    const dir = join(workspace, version);
    console.log('Checking', library, 'with React', version);
    install(dir, version, library);
    if (!legacy) await checkTreeShaking(dir);
    build(dir);
    await checkBrowser(dir);
    console.log('Passed with React', version);
  }
} finally {
  rmSync(workspace, { recursive: true, force: true, maxRetries: 3 });
}
