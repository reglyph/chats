import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// Ship the exact notices from the same packages as the standalone bundle.
const read = (file) => readFileSync('node_modules/' + file, 'utf8').trim();
const notices = ['Third-party notices for @reglyph/chats/widget.js'];

for (const name of [
  'react',
  'react-dom',
  'scheduler',
  '@bem-react/classname',
]) {
  const pkg = JSON.parse(read(name + '/package.json'));
  const bem = name === '@bem-react/classname';

  assert.equal(
    pkg.license,
    bem ? 'MPL-2.0' : 'MIT',
    'Review the license of ' + name,
  );
  notices.push(name + ' ' + pkg.version + ' (' + pkg.license + ')');

  if (bem) {
    // The unmodified module is available in this exact npm source archive.
    notices.push(
      'Source: https://registry.npmjs.org/@bem-react/classname/-/classname-' +
        pkg.version +
        '.tgz',
    );
  }

  notices.push(read(name + (bem ? '/LICENSE.md' : '/LICENSE')));
}

export function writeNotices(directory) {
  writeFileSync(
    join(directory, 'THIRD_PARTY_NOTICES.txt'),
    notices.join('\n\n') + '\n',
  );
}

if (process.argv[1] === import.meta.filename) writeNotices('dist');
