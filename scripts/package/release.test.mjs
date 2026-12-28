import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { name, planRelease } from './release.mjs';

// Real Git ranges exercise batched pushes, divergent branches and squash merges.
function fixture(t, stable = '0.19.1') {
  const cwd = mkdtempSync(join(tmpdir(), 'chats-history-'));

  t.after(() => rmSync(cwd, { recursive: true, force: true, maxRetries: 3 }));
  const git = (...args) =>
    execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();

  git('init', '-q', '-b', 'master');
  git('config', 'user.email', 'test@example.invalid');
  git('config', 'user.name', 'Release test');
  git('config', 'commit.gpgsign', 'false');

  function commit(message) {
    git('commit', '-q', '--allow-empty', '-m', message);

    return git('rev-parse', 'HEAD');
  }

  const start = commit('chore: initial release');
  const metadata = {
    name,
    'dist-tags': { latest: stable },
    'versions': { [stable]: { gitHead: start } },
  };

  function plan(sha, branch = 'develop', base = '0.19.0') {
    return planRelease({ base, metadata, sha, branch }, cwd);
  }

  function publish(sha, version, tag = 'beta') {
    const branch = tag === 'beta' ? 'develop' : 'master';

    assert.deepEqual(plan(sha, branch), { version, tag, publish: true });
    metadata.versions[version] = { gitHead: sha };
    metadata['dist-tags'][tag] = version;
  }

  return { start, metadata, git, commit, plan, publish };
}

test('increments beta numerically, carries a feature across fixes and resets for a new target', (t) => {
  const { commit, metadata, publish, plan } = fixture(t);

  publish(commit('fix(chat): restore focus'), '0.19.2-beta.1');
  publish(commit('perf: reduce renders'), '0.19.2-beta.2');
  publish(commit('feat: add replies'), '0.20.0-beta.1');
  const sha = commit('fix(input): keep a draft');

  publish(sha, '0.20.0-beta.2');
  metadata.versions['0.20.0-beta.10'] = { gitHead: sha };
  metadata.versions['0.20.0-rc.12'] = {};
  publish(commit('fix: preserve selection'), '0.20.0-beta.11');
  assert.equal(metadata['dist-tags'].latest, '0.19.1');
  assert.equal(plan(commit('docs: describe replies')).publish, false);
});

test('publishes the highest change in a batch and promotes the same commit once', (t) => {
  const { commit, publish, plan } = fixture(t);

  commit('fix: keep focus');
  commit('feat(input): attach files');
  const sha = commit('ci: enable release checks');

  publish(sha, '0.20.0-beta.1');
  assert.equal(plan(sha).publish, false);
  publish(sha, '0.20.0', 'latest');
  assert.equal(plan(sha, 'master').publish, false);
  assert.equal(plan(sha).publish, false);
  publish(commit('fix: show progress'), '0.20.1-beta.1');
});

test('skips a batch containing only non-release changes on both branches', (t) => {
  const { commit, plan } = fixture(t);

  for (const type of [
    'chore',
    'docs',
    'ci',
    'test',
    'refactor',
    'style',
    'build',
  ]) {
    commit(type + ': update fixtures');
  }

  const sha = commit('docs: update the guide\n\nfeat: an example in the body');

  for (const branch of ['master', 'develop']) {
    assert.equal(plan(sha, branch).publish, false);
  }
});

test('requires a deliberate manifest bump for 1.0.0', (t) => {
  const { commit, plan } = fixture(t, '0.99.9');
  const sha = commit('refactor(api)!: remove a prop');

  assert.equal(plan(sha).version, '0.100.0-beta.1');
  assert.equal(plan(sha, 'master').version, '0.100.0');
  assert.equal(plan(sha, 'master', '1.0.0').version, '1.0.0');
  assert.throws(() => plan(sha, 'master', '1.1.0'), /explicit 1.0.0/);
});

test('gives the breaking change footer priority after 1.0', (t) => {
  const { commit, plan } = fixture(t, '1.2.3');

  commit('feat: add a control');
  const sha = commit('fix: update props\n\nBREAKING CHANGE: remove an option');

  assert.equal(plan(sha, 'master', '1.2.0').version, '2.0.0');
  assert.equal(plan(sha, 'develop', '1.2.0').version, '2.0.0-beta.1');
});

test('supports the hyphenated breaking footer before 1.0', (t) => {
  const { commit, plan } = fixture(t);
  const sha = commit(
    'chore: change requirements\n\nBREAKING-CHANGE: require Node 22',
  );

  assert.equal(plan(sha, 'master').version, '0.20.0');
});

test('does not count the previous feature twice after a squash release', (t) => {
  const { commit, git, publish, plan } = fixture(t);

  git('switch', '-qc', 'develop');
  publish(commit('feat: add reactions'), '0.20.0-beta.1');
  git('switch', '-q', 'master');
  publish(commit('feat: release reactions (#10)'), '0.20.0', 'latest');
  git('switch', '-q', 'develop');
  git('merge', '-q', '--no-ff', 'master', '-m', 'Merge master into develop');
  assert.equal(plan(commit('docs: refresh guides')).publish, false);
  publish(commit('perf: reduce memory use'), '0.20.1-beta.1');
});

test('does not publish a stale retry or move a rolled back latest tag', (t) => {
  const { commit, metadata, publish, plan } = fixture(t);
  const stale = commit('fix: handle retries');
  const current = commit('perf: reuse arrays');

  publish(current, '0.19.2-beta.1');
  assert.throws(() => plan(stale), /is-ancestor/);
  publish(current, '0.19.2', 'latest');
  assert.throws(() => plan(stale, 'master'), /is-ancestor/);
  metadata['dist-tags'].latest = '0.19.1';
  const next = commit('fix: reviewed recovery');

  assert.throws(() => plan(next, 'master'), /rollback/);
  assert.equal(plan(next, 'master', '0.19.3').version, '0.19.3');
});

test('allows an explicit release and avoids repeat betas for docs changes', (t) => {
  const { commit, plan, metadata } = fixture(t);
  const sha = commit('chore: prepare a new release line');

  assert.equal(plan(sha, 'master', '0.20.0').version, '0.20.0');
  assert.equal(plan(sha, 'develop', '0.20.0').version, '0.20.0-beta.1');
  metadata.versions['0.20.0-beta.1'] = { gitHead: sha };
  assert.equal(
    plan(commit('docs: refresh the link'), 'develop', '0.20.0').publish,
    false,
  );
});

test('rejects unknown branches, invalid inputs and incomplete metadata', (t) => {
  const { commit, plan, metadata } = fixture(t);
  const sha = commit('fix: validate input');

  assert.throws(() => plan(sha, 'feature/test'));
  assert.throws(() => plan(sha, 'master', '0.19.0-rc.1'));
  assert.throws(() => plan('invalid'));
  metadata.name = 'other';
  assert.throws(() => plan(sha));
  metadata.name = name;
  metadata.versions['0.19.1'] = {};
  assert.throws(() => plan(sha), /gitHead/);
  metadata.versions = {};
  assert.throws(() => plan(sha), /Missing latest/);
});
