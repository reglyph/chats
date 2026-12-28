import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '../..');
const lock = JSON.parse(readFileSync(resolve(root, 'package-lock.json')));
const version = lock.packages['node_modules/playwright'].version;
const node = readFileSync(resolve(root, '.nvmrc'), 'utf8').trim();
const args = process.argv.slice(2);
const update = args[0] === 'update';

if (update) args.shift();
if (args.some((arg) => /^(-u|--update-snapshots|--config|-c)/.test(arg))) {
  throw new Error('Use playwright:docker:update to change snapshots.');
}

// Docker caches npm ci by manifest contents. Use the resulting image ID so
// concurrent worktrees never share a mutable tag or a node_modules volume.
const image = execFileSync(
  'docker',
  [
    'build',
    '--quiet',
    '--file',
    'playwright/test-runner/Dockerfile',
    '--build-arg',
    `PLAYWRIGHT_VERSION=${version}`,
    '--build-arg',
    `NODE_VERSION=${node}`,
    '.',
  ],
  { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] },
).trim();

function bind(path, writable = false) {
  const source = resolve(root, path);
  const target = '/playwright-test-runner/' + path;

  return ['--volume', `${source}:${target}:${writable ? 'rw' : 'ro'}`];
}

const result = spawnSync(
  'docker',
  [
    'run',
    '--rm',
    '--init',
    '--shm-size=1g',
    ...bind('playwright', true),
    ...bind('src', update),
    ...bind('styles'),
    ...bind('tsconfig.json'),
    image,
    ...(update ? ['--update-snapshots=all'] : []),
    ...args,
  ],
  { stdio: 'inherit' },
);

if (result.error) throw result.error;

process.exitCode = result.status ?? 1;
