import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFileSync, readFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '../..');

export function npm(cwd, ...args) {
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

// CI tests the exact archive from the build job. Local tests pack dist on demand.
export function testArchive(directory) {
  const source = process.env.REGLYPH_ARCHIVE;

  if (!source) return pack(directory);

  const filename = basename(source);

  copyFileSync(source, join(directory, filename));

  return filename;
}

export function pack(directory) {
  const [archive] = JSON.parse(
    npm(
      root,
      'pack',
      '--json',
      '--ignore-scripts',
      // npm 10 can still run prepare. Keep Husky output out of the JSON.
      '--foreground-scripts=false',
      '--pack-destination',
      directory,
    ),
  );
  const paths = archive.files.map((file) => file.path);

  assert.deepEqual(archive.bundled, [], 'No bundled npm dependencies');
  const { dependencies } = JSON.parse(readFileSync(join(root, 'package.json')));

  assert.deepEqual(Object.keys(dependencies), ['@bem-react/classname']);

  for (const name of [
    'chats.js',
    'index.d.ts',
    'styles.css',
    'styles.css.d.ts',
    'widget.js',
    'THIRD_PARTY_NOTICES.txt',
  ]) {
    assert(paths.includes('dist/' + name), 'Missing ' + name);
  }

  assert.doesNotMatch(
    readFileSync(join(root, 'dist/widget.js'), 'utf8'),
    /Bearer demo-|X-Demo-|demoPolicy|\/alt\/dialogs|VITE_API_URL/,
    'Keep synthetic credentials and fault injection out of the standalone script',
  );
  assert.deepEqual(
    paths.filter((file) => file.endsWith('.css')),
    ['dist/styles.css'],
  );

  for (const file of paths) {
    if (file.endsWith('.js') && file !== 'dist/widget.js') {
      assert.doesNotMatch(
        readFileSync(join(root, file), 'utf8'),
        /\b(fetch|ChatClient|createHttpAdapter)\b/,
        'Keep the transport out of ' + file,
      );
    }

    assert.match(
      file,
      /^(package\.json|README\.md|LICENSE|dist\/THIRD_PARTY_NOTICES\.txt|dist\/.+\.(js|css|d\.ts))$/,
    );
    assert.doesNotMatch(
      file,
      /__tests__|__stories__|__snapshots__|\.test\.|\.stories\.|\/integration\/|\/examples\/|\/playground\/|\/demo\//,
    );
  }

  return archive.filename;
}
