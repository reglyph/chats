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
import { dirname, join, resolve } from 'node:path';
import { chromium } from 'playwright';
import { preview } from 'vite';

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

function npm(cwd, ...args) {
  // npm.cmd is a shell script on Windows. Use the same CLI as npm run.
  const cli =
    process.env.npm_execpath ??
    (process.platform === 'win32'
      ? join(dirname(process.execPath), 'node_modules/npm/bin/npm-cli.js')
      : undefined);
  return execFileSync(
    cli ? process.execPath : 'npm',
    cli ? [cli, ...args] : args,
    {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'inherit'],
    },
  );
}

function pack(directory) {
  const [archive] = JSON.parse(
    npm(
      root,
      'pack',
      '--json',
      '--ignore-scripts',
      '--pack-destination',
      directory,
    ),
  );
  const paths = archive.files.map((file) => file.path);
  for (const name of ['chats.js', 'index.d.ts', 'styles.css', 'widget.js']) {
    assert(paths.includes('dist/' + name), 'Missing ' + name);
  }
  for (const file of paths) {
    assert.match(
      file,
      /^(package\.json|README\.md|LICENSE|dist\/.+\.(js|css|d\.ts))$/,
    );
    assert.doesNotMatch(
      file,
      /__tests__|__stories__|__snapshots__|\.test\.|\.stories\./,
    );
  }
  return 'file:../' + archive.filename;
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
  const entry = legacy ? 'legacy.tsx' : 'consumer.tsx';
  copyFileSync(join(import.meta.dirname, entry), join(dir, 'main.tsx'));
  writeFileSync(
    join(dir, 'index.html'),
    '<!doctype html><div id="root"></div><script type="module" src="/main.tsx"></script>',
  );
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
    );
  }
  run('node_modules/vite/bin/vite.js', 'build');
  if (!legacy) {
    copyFileSync(join(import.meta.dirname, 'ssr.mjs'), join(dir, 'ssr.mjs'));
    run('ssr.mjs');
  }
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
    if (legacy) {
      for (const text of [
        'Alex',
        'Order ready?',
        'Support',
        'Yes, ready for pickup.',
      ]) {
        await page.getByText(text, { exact: true }).waitFor();
      }
    } else {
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
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser?.close();
    await server.close();
  }
}

const workspace = mkdtempSync(join(tmpdir(), 'reglyph-consumer-'));
try {
  const library = legacy ? '0.2.0' : pack(workspace);
  const versions = legacy
    ? ['19.1.0']
    : choice
      ? [choice]
      : Object.keys(reactTypes);
  for (const version of versions) {
    const dir = join(workspace, version);
    console.log('Checking', library, 'with React', version);
    install(dir, version, library);
    build(dir);
    await checkBrowser(dir);
    console.log('Passed with React', version);
  }
} finally {
  rmSync(workspace, { recursive: true, force: true, maxRetries: 3 });
}
