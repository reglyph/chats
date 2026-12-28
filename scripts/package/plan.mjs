import assert from 'node:assert/strict';
import { appendFileSync, readFileSync } from 'node:fs';
import { name, planRelease, registry } from './release.mjs';

const manifest = JSON.parse(readFileSync('package.json', 'utf8'));
const lock = JSON.parse(readFileSync('package-lock.json', 'utf8'));

assert.equal(manifest.name, name);
assert.equal(
  manifest.version,
  lock.version,
  'Update the root lockfile version',
);
assert.equal(manifest.version, lock.packages[''].version);
const { GITHUB_SHA: sha, GITHUB_REF: ref, GITHUB_OUTPUT: output } = process.env;

assert.match(ref, /^refs\/heads\/(develop|master)$/);
// A cached version list can make consecutive runs select the same number.
const url = new URL(name.replace('/', '%2f'), registry);

url.searchParams.set('plan', String(Date.now()));
const response = await fetch(url, {
  redirect: 'error',
  signal: AbortSignal.timeout(20000),
  headers: { 'cache-control': 'no-cache' },
});

assert(response.ok, 'Cannot check npm versions. HTTP ' + response.status);
const metadata = await response.json();
const plan = planRelease({
  base: manifest.version,
  branch: ref.slice('refs/heads/'.length),
  metadata,
  sha,
});
const summary = plan.publish
  ? 'Preparing ' + name + '@' + plan.version + ' with tag ' + plan.tag
  : plan.reason;

console.log(summary, sha);

if (process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary + '\n');
}
if (output) {
  appendFileSync(output, 'publish=' + plan.publish + '\n');

  if (plan.publish) {
    appendFileSync(
      output,
      'version=' + plan.version + '\ntag=' + plan.tag + '\n',
    );
  }
}
