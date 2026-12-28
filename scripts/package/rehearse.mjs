import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { npm } from './archive.mjs';
import { exampleInputs } from './examples.mjs';
import { name, registry } from './release.mjs';
import { checkDelivery } from './staging.mjs';

const root = process.cwd();
const stable = JSON.parse(readFileSync('package.json')).version;

assert.match(stable, /^\d+\.\d+\.\d+$/);
const versions = JSON.parse(
  npm(
    root,
    'view',
    name,
    'versions',
    '--json',
    '--prefer-online',
    '--registry',
    registry,
  ),
);

assert(
  !versions.includes(stable),
  'Choose a new stable version before rehearsing',
);
let index = 0;

while (versions.includes(stable + '-rc.' + index)) index++;

const candidate = stable + '-rc.' + index;
const output = resolve('npm-package/rehearsal');
const work = mkdtempSync(join(tmpdir(), 'reglyph-release-'));

process.env.HUSKY = '0';
process.env.STORYBOOK_DISABLE_TELEMETRY = '1';
delete process.env.GITHUB_OUTPUT;

function git(...args) {
  return execFileSync('git', args, { encoding: 'utf8' }).trim();
}

// Include local edits, but exclude ignored outputs, credentials and installed
// dependencies. A dirty source is labelled as such and never stamped as HEAD.
function copyInputs() {
  const inputs = [
    'package.json',
    'package-lock.json',
    'README.md',
    'LICENSE',
    'tsconfig.json',
    'tsconfig.build.json',
    'vite.config.ts',
    'vite.widget.config.ts',
    'src',
    'styles',
    '.storybook',
    'scripts/package',
    ...exampleInputs,
  ];
  const paths = git('ls-files', '-coz', '--exclude-standard', '--', ...inputs)
    .split('\0')
    .filter((file) => file && existsSync(file))
    .sort();
  const hash = createHash('sha256');

  for (const path of paths) {
    const target = join(work, path);

    mkdirSync(dirname(target), { recursive: true });
    copyFileSync(path, target);
    hash
      .update(path + '\0')
      .update(readFileSync(target))
      .update('\0');
  }

  return {
    head: git('rev-parse', 'HEAD'),
    dirty: Boolean(git('status', '--porcelain', '--', ...inputs)),
    sourceSha256: hash.digest('hex'),
  };
}

function integrity(path, algorithm) {
  return (
    algorithm +
    '-' +
    createHash(algorithm).update(readFileSync(path)).digest('base64')
  );
}

async function verify(version, source) {
  console.log('Preparing', version);
  npm(
    work,
    'version',
    version,
    '--allow-same-version',
    '--no-git-tag-version',
    '--ignore-scripts',
  );

  if (!source.dirty) npm(work, 'pkg', 'set', 'gitHead=' + source.head);

  npm(work, 'run', 'build');
  console.log(npm(work, 'run', 'pack:release').trim());
  const file = 'reglyph-chats-' + version + '.tgz';
  const archive = join(work, 'npm-package', file);
  const dir = join(work, version);

  mkdirSync(dir);
  execFileSync('tar', ['-xzf', archive, '--strip-components=1', '-C', dir]);
  const manifest = JSON.parse(readFileSync(join(dir, 'package.json')));

  assert.equal(manifest.name, name);
  assert.equal(manifest.version, version);
  assert.deepEqual(Object.keys(manifest.exports).sort(), [
    '.',
    './styles.css',
    './widget.js',
  ]);

  if (!source.dirty) assert.equal(manifest.gitHead, source.head);

  const widget = 'dist/widget.js';
  const digest = {
    file,
    integrity: integrity(archive, 'sha512'),
    widget: integrity(join(dir, widget), 'sha256'),
  };
  const dryRun = JSON.parse(
    npm(
      work,
      'publish',
      archive,
      '--dry-run',
      '--tag',
      version === candidate ? 'next' : 'latest',
      '--json',
      '--ignore-scripts',
      '--access',
      'public',
      '--registry',
      registry,
    ),
  );

  assert.equal(dryRun.integrity, digest.integrity);
  process.env.REGLYPH_ARCHIVE = archive;
  console.log(npm(work, 'run', 'test:package').trim());
  await checkDelivery(version, archive, dir);

  return digest;
}

function compare() {
  function files(version) {
    const root = join(work, version);

    return readdirSync(root, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => relative(root, join(entry.parentPath, entry.name)))
      .sort();
  }

  const paths = files(stable);

  assert.deepEqual(files(candidate), paths);

  for (const path of paths) {
    const file = path.replaceAll('\\', '/');
    const before = readFileSync(join(work, candidate, path));
    const after = readFileSync(join(work, stable, path));

    if (file === 'package.json' || file === 'dist/widget.js') {
      const expected = before
        .toString()
        .replaceAll(JSON.stringify(candidate), JSON.stringify(stable));

      assert.notEqual(
        expected,
        before.toString(),
        'Missing RC version in ' + path,
      );
      assert.equal(
        expected,
        after.toString(),
        'Unexpected release difference in ' + path,
      );
    } else {
      assert(before.equals(after), 'Unexpected release difference in ' + path);
    }
  }
}

try {
  const source = copyInputs();

  console.log(source);
  npm(
    work,
    'ci',
    '--ignore-scripts',
    '--prefer-offline',
    '--no-audit',
    '--no-fund',
  );
  const rc = await verify(candidate, source);
  const release = await verify(stable, source);

  compare();
  delete process.env.REGLYPH_ARCHIVE;
  console.log(npm(work, 'run', 'test:package', '--', '--legacy').trim());
  mkdirSync(output, { recursive: true });

  for (const { file } of [rc, release])
    copyFileSync(join(work, 'npm-package', file), join(output, file));

  const result = { ...source, rc, release, legacy: '0.2.0' };

  writeFileSync(
    join(output, 'checksums.json'),
    JSON.stringify(result, null, 2) + '\n',
  );
  console.log('Rehearsal passed. Local files only.', output, result);
} finally {
  rmSync(work, { recursive: true, force: true, maxRetries: 3 });
}
