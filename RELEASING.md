# Releasing @reglyph/chats

A push to `master` starts the [publication workflow](.github/workflows/npm.yml).
Treat merging to that branch as the release decision. A PR or a push to
`develop` runs checks without publishing. See the [0.19.0 verification
report](reports/0.19.0.md) for the original checks and the
[pre-release refactor report](reports/pre-release-refactor.md) for the latest local results.

## Rehearse locally

Use a fresh checkout, the library's pinned Node version, npm, Git, `tar`
and Playwright browsers. Allow npm registry reads. Run at the repository root.

```sh
npm ci --no-audit
npm run playwright:install
npm run test:release
npm run rehearse:release
```

The [rehearsal](scripts/package/rehearse.mjs) selects the first unused
`-rc.N` for the unpublished version in the manifest. It copies build inputs
to a temporary directory, runs a clean install and builds twice. It leaves
the source manifest, lockfile, branches, tags and npm registry unchanged.
It runs `npm publish --dry-run` with `next` for the candidate and `latest`
for the stable archive. This tests packaging only. It cannot verify OIDC
authorization.

For each archive it runs the README and expanded examples in clean React
18.3.1 and 19.1.0 projects, checks the API guide's TypeScript mapper, tests
SSR and verifies the script over loopback HTTP. The browser sends a message,
reloads the conversation, destroys the widget and follows a fallback link on
a page with the tag disabled. It then checks the 0.2.0 app with the published
package. The two archives must contain identical files apart from version
literals in `package.json` and `dist/widget.js`.

Find the two tarballs and `checksums.json` in `npm-package/rehearsal/`.
Inspect the source digest, SHA-512 archive integrities and SHA-256 script
integrities. When the report says `dirty: true`, the source includes local
changes. Repeat on the approved clean commit to record its `gitHead`.
Use the newly produced files only after the command succeeds.

Install the documentation dependencies with `npm --prefix website ci`. In a POSIX
shell, test a specific build with the commands below. In PowerShell, assign
the absolute path to `$env:REGLYPH_ARCHIVE` before running the widget suite.

```sh
REGLYPH_ARCHIVE="$PWD/npm-package/rehearsal/reglyph-chats-0.19.0.tgz" npm run test:widget
npm run test:e2e
npm run playwright:docker
npm run build
npm run test:performance
```

Repeat the widget test for the RC. The widget suite uses intercepted requests. The other E2E tests cover the documentation playground. Run `npm run test:performance -- --chrome`
on a fixed machine with Chrome installed to compare input latency.

## Record the independent checks

Use synthetic data and record the commit, archive integrity, OS and browser
versions, device or reader, time, observed result and any help required.
Record problems against the relevant acceptance ID and repeat after fixes.

### Keyboard, speech and phone (A18)

1. Run `npm run demo` in the [landing playground](https://github.com/reglyph/landing/tree/master/playground) with the candidate installed. Open the [visitor](http://127.0.0.1:5189/plain-html/)
   and [agent](http://127.0.0.1:5189/?view=http&identity=agent) in separate
   windows. In the agent inbox, Tab to search, type **Alex**, then press
   Enter to open **Alex Morgan**. Check that Tab skips conversation rows
   and repeated Reply buttons. Try the steps in both themes.
2. With a keyboard and NVDA or VoiceOver, open support, tab to the editor
   and type a draft. Send one reply from the agent. Record what you hear.
   The reader should announce the new text once. Check that loading older
   history and updating a receipt do not replay messages. The draft and
   focus should stay in place. From the draft, press Alt+↑ to reach Reply.
   Use the arrow keys to browse replies and check that the reader announces
   the corresponding message. Escape should return to the draft. Press
   Escape again to return focus to the launcher.
3. On a real phone use a test site serving the pinned script and a test API.
   The demo binds to loopback. Keep the synthetic service private.
   Test typing, multiline input, sending, retrying after an interruption,
   rotation and dismissing the keyboard. Check the labels, caret and
   keyboard focus indicator. The editor and send action should stay usable
   above the on-screen keyboard.

### Installation and contribution (A20)

Give an independent developer the tarball, README, test service and a
prepared host page. Let them follow the instructions without coaching.

- Time the first React send after dependency installation (target 15 minutes).
  Change one instance's theme, then replace the sample
  [receipt uploader](scripts/package/consumer.tsx). Confirm a rejected
  upload preserves the draft.
- With the API and static assets ready, time the first send via
  [one script tag](website/src/content/docs/getting-started/html-quick-start.md)
  (target 5 minutes). Check the reply in the agent window. Record time
  spent adapting a different response format separately.
- Ask a new contributor to try the
  [Avatar exercise](CONTRIBUTING.md#first-contribution-exercise).
  Collect their story, ref test, snapshot diff, commands and questions.
  Correct instructions that needed explanation and have the contributor retry.

## Approve and verify

1. Review the current [master to develop comparison](https://github.com/reglyph/chats/compare/master...develop).
   [PR #1](https://github.com/reglyph/chats/pull/1) closed without merging.
   Review the actual release head and confirm the old token-based
   `publish.yml` is absent from the merge result. Review the changelog,
   migration guide, [setup](CONTRIBUTING.md#one-time-setup), npm trusted
   publisher, environment and version before authorizing a merge.
2. Require passing checks on the final source and complete the independent
   checks above. Stop for lost messages, duplicate idempotent writes, leaked
   data across sessions, broken installation, unexpected focus changes or
   any unresolved blocking regression. Preserve the final CI artifacts.
3. After approval, the workflow on `master` selects the unused stable version,
   stamps the checkout, checks the actual tarball and publishes that artifact.
   The first release starts at 0.19.0. A later push on that line normally
   increments the patch. A manual upload of the local rehearsal files is
   unnecessary. CI stamps the actual commit, so use CI's integrity for npm.
4. Verify `npm view @reglyph/chats@0.19.0 version gitHead dist.integrity` and
   `npm view @reglyph/chats dist-tags`. Substitute the version reported by CI.
   Install that version in a clean app and run the README example.
   Serve its `widget.js` and `THIRD_PARTY_NOTICES.txt` at a versioned path.
   Check the served script bytes against the archive and confirm
   `window.ReglyphChats.version` before switching your site to that URL.

## Roll back the first release

1. Pause merges into `master`. Keep the old and new artifacts available.
2. Disable the tag, destroy any live handle and enable the verified fallback
   contact link. Version 0.2.0 has no standalone script. On later releases
   restore the previous versioned script and matching service contract.
3. Restore the last compatible application artifact, or restore its source
   and lockfile, pin `@reglyph/chats@0.2.0` and rebuild. Verify the legacy
   JSX, contact page and sign-out flow. A registry tag change alone cannot
   repair an already deployed bundle.
4. An authorized npm maintainer can restore the old default with
   `npm dist-tag add @reglyph/chats@0.2.0 latest`. Verify the tag and
   tell consumers which exact version to pin. Semver ranges and existing
   lockfiles can still resolve the affected package.
5. Assign the fix a version above every published stable version and
   repeat the checks. The release planner stops ordinary patch increments
   after a rollback. Never reuse a published version.
