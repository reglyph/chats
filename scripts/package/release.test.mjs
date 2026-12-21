import assert from 'node:assert/strict';
import test from 'node:test';
import { name, planRelease } from './release.mjs';

const sha = 'a'.repeat(40);
const last = 'b'.repeat(40);
const base = '0.19.0';
function published(latest, extra = {}) {
  return {
    name,
    'versions': { [latest]: { gitHead: last }, ...extra },
    'dist-tags': { latest },
  };
}

test('the first master release uses the requested version', () => {
  assert.deepEqual(planRelease(base, published('0.2.0'), sha), {
    version: base,
    publish: true,
  });
});

test('picks the next patch numerically and ignores prerelease builds', () => {
  const registry = published('0.19.10', {
    '0.19.9': {},
    '0.20.0-rc.1': { gitHead: sha },
  });
  assert.deepEqual(planRelease(base, registry, sha), {
    version: '0.19.11',
    publish: true,
    previous: last,
  });
});

test('an explicit higher version starts a new release line', () => {
  assert.equal(
    planRelease('0.20.0', published('0.19.10'), sha).version,
    '0.20.0',
  );
});

test('rerunning a published commit leaves latest alone even after other pushes', () => {
  const registry = published('0.19.1', { [base]: { gitHead: sha } });
  assert.deepEqual(planRelease(base, registry, sha), {
    version: base,
    publish: false,
  });
  assert.equal(planRelease(base, registry, last).publish, false);
});

test('blocks a stale release line and a rolled back latest tag', () => {
  assert.throws(() => planRelease(base, published('0.20.0'), sha), /older/);
  assert.throws(
    () => planRelease(base, published(base, { '0.19.2': {} }), sha),
    /rollback/,
  );
});

test('a reviewed fix above all published versions resumes releases after rollback', () => {
  const registry = published(base, { '0.19.2': {} });
  assert.deepEqual(planRelease('0.19.3', registry, sha), {
    version: '0.19.3',
    publish: true,
  });
});

test('fails closed on a malformed registry response or release input', () => {
  const registry = published(base);
  assert.throws(() => planRelease(base, {}, sha));
  assert.throws(() => planRelease(base, { ...registry, versions: {} }, sha));
  assert.throws(() => planRelease(base, { ...registry, name: 'other' }, sha));
  assert.throws(() => planRelease('0.19.0-rc.1', registry, sha));
  assert.throws(() => planRelease(base, registry, 'invalid'));
});
