import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import semver from 'semver';

export const name = '@reglyph/chats';
export const registry = 'https://registry.npmjs.org/';

const commit = /^[a-f0-9]{40}$/;
const betaVersion = /^\d+\.\d+\.\d+-beta\.[1-9]\d*$/;

function increment(messages, stable) {
  let bump;

  for (const message of messages) {
    const header = /^([a-z]+)(?:\([^\r\n()]+\))?(!)?: \S/i.exec(message);

    if (!header) continue;
    if (header[2] || /^BREAKING[ -]CHANGE: \S/m.test(message)) {
      return semver.major(stable) === 0 ? 'minor' : 'major';
    }

    const type = header[1].toLowerCase();

    if (type === 'feat') bump = 'minor';
    if (type === 'fix' || type === 'perf') bump ??= 'patch';
  }

  return bump;
}

export function planRelease(
  { base, metadata, sha, branch },
  cwd = process.cwd(),
) {
  assert.match(sha, commit);
  assert(branch === 'develop' || branch === 'master', 'Unknown release branch');
  assert(
    semver.valid(base) === base && !semver.prerelease(base),
    'Expected a stable version',
  );
  assert.equal(metadata.name, name);
  const versions = metadata.versions;
  const tags = metadata['dist-tags'];

  assert(
    tags?.latest && Object.hasOwn(versions, tags.latest),
    'Missing latest version',
  );
  const all = Object.keys(versions);
  const stable = semver.maxSatisfying(all, '*');

  assert(stable, 'No stable release in the registry');
  const beta = branch === 'develop';
  const tag = beta ? 'beta' : 'latest';
  const published = all.find(
    (v) =>
      versions[v].gitHead === sha &&
      (semver.satisfies(v, '*') || (beta && betaVersion.test(v))),
  );

  if (published)
    return { publish: false, reason: 'Already published ' + published };

  const manual = semver.gt(base, stable);

  if (!manual) {
    assert.equal(
      stable,
      tags.latest,
      'Latest was moved. Review the rollback before publishing.',
    );
  }
  if (semver.major(stable) === 0 && semver.major(base) > 0) {
    assert.equal(
      base,
      '1.0.0',
      'The first stable major must be an explicit 1.0.0',
    );
  }

  const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8' });
  const previous = versions[stable].gitHead;

  assert.match(previous, commit, 'Missing stable gitHead');

  if (!beta) git('merge-base', '--is-ancestor', previous, sha);

  const betas = all
    .filter((v) => betaVersion.test(v) && semver.valid(v))
    .sort(semver.rcompare);
  const last = beta && betas[0];
  const pending = last && semver.gt(last, stable);
  const exclude = [];

  if (last) {
    const head = versions[last].gitHead;

    assert.match(head, commit, 'Missing beta gitHead');

    if (pending) {
      // Do not move an active beta line backwards on a stale workflow retry.
      git('merge-base', '--is-ancestor', head, sha);
    }

    // A squash release on master may have a different SHA from its beta.
    exclude.push('^' + head);
  }

  // Inspect the entire unpublished batch, including commits from failed runs.
  const messages = git(
    'log',
    '-z',
    '--format=%B',
    '--right-only',
    '--cherry-pick',
    previous + '...' + sha,
    ...exclude,
  ).split('\0');
  const bump = increment(messages, stable);
  const line = pending && last.split('-')[0];

  if (!bump && !(manual && (!line || semver.gt(base, line)))) {
    return { publish: false, reason: 'No release changes' };
  }

  let version = bump ? semver.inc(stable, bump) : base;

  if (semver.gt(base, version)) version = base;
  if (beta) {
    // A fix following a feature stays on the same minor preview.
    if (line && semver.gt(line, version)) version = line;

    const prefix = version + '-beta.';
    const current = betas.find((v) => v.startsWith(prefix));
    const sequence = current ? Number(current.slice(prefix.length)) + 1 : 1;

    assert(Number.isSafeInteger(sequence), 'Invalid beta sequence');
    version = prefix + sequence;
  }

  assert(
    semver.valid(version) && !Object.hasOwn(versions, version),
    'Invalid or occupied version',
  );

  return { publish: true, version, tag };
}
