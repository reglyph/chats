import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { appendFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pack } from './archive.mjs';
import { name, registry } from './release.mjs';

const manifest = JSON.parse(readFileSync('package.json', 'utf8'));
const lock = JSON.parse(readFileSync('package-lock.json', 'utf8'));

assert.equal(manifest.name, name);
assert.equal(manifest.version, lock.version);
assert.equal(manifest.version, lock.packages[''].version);
assert(!manifest.private);
assert.equal(
  manifest.repository.url,
  'git+https://github.com/reglyph/chats.git',
);
assert.deepEqual(manifest.publishConfig, { access: 'public', registry });

const directory = 'npm-package';

mkdirSync(directory, { recursive: true });
const filename = pack(directory);

assert.equal(filename, 'reglyph-chats-' + manifest.version + '.tgz');
const file = join(directory, filename);
const integrity =
  'sha512-' + createHash('sha512').update(readFileSync(file)).digest('base64');

console.log(file, integrity);

if (process.env.GITHUB_OUTPUT) {
  appendFileSync(
    process.env.GITHUB_OUTPUT,
    `version=${manifest.version}\nintegrity=${integrity}\n`,
  );
}
