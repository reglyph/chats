import assert from 'node:assert/strict';
import semver from 'semver';

export const name = '@reglyph/chats';
export const registry = 'https://registry.npmjs.org/';

// package.json sets the first version of each release line. Never reuse
// a version, including after a rollback of the latest tag.
export function planRelease(base, metadata, sha) {
  assert.match(sha, /^[a-f0-9]{40}$/);
  assert(
    semver.valid(base) === base && !semver.prerelease(base),
    'Expected a stable version',
  );
  assert.equal(metadata.name, name);
  const versions = metadata.versions;
  const latest = metadata['dist-tags']?.latest;
  assert(latest && Object.hasOwn(versions, latest), 'Missing latest version');
  const stable = semver.maxSatisfying(Object.keys(versions), '*');
  assert(stable, 'No stable release in the registry');
  const existing = Object.keys(versions).find(
    (version) =>
      versions[version].gitHead === sha && semver.satisfies(version, '*'),
  );
  if (existing) return { version: existing, publish: false };

  // An explicit version above every release also permits a reviewed fix after rollback.
  if (semver.gt(base, stable)) return { version: base, publish: true };
  assert.equal(
    stable,
    latest,
    'Latest was moved. Review the rollback before publishing.',
  );
  assert(
    semver.major(base) === semver.major(stable) &&
      semver.minor(base) === semver.minor(stable),
    'This release line is older than npm latest',
  );
  return {
    version: semver.inc(stable, 'patch'),
    publish: true,
    previous: versions[stable].gitHead,
  };
}
