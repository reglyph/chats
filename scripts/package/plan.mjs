import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { appendFileSync, readFileSync } from 'node:fs';
import { name, planRelease, registry } from './release.mjs';

const manifest = JSON.parse(readFileSync('package.json', 'utf8'));
assert.equal(manifest.name, name);
const { GITHUB_SHA: sha, GITHUB_OUTPUT: output } = process.env;
const response = await fetch(registry + name.replace('/', '%2f'), {
  redirect: 'error',
  signal: AbortSignal.timeout(20000),
});
assert(response.ok, 'Cannot check npm versions. HTTP ' + response.status);
const plan = planRelease(manifest.version, await response.json(), sha);
if (plan.previous) {
  // A retry of an old, failed workflow must not supersede a newer release.
  assert.match(plan.previous, /^[a-f0-9]{40}$/);
  execFileSync('git', ['merge-base', '--is-ancestor', plan.previous, sha]);
}
console.log(
  plan.publish ? 'Preparing' : 'Already published',
  name,
  plan.version,
  sha,
);
if (output)
  appendFileSync(output, `version=${plan.version}\npublish=${plan.publish}\n`);
