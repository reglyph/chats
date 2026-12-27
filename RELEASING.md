# Releasing @reglyph/chats

## Release channels

In [reglyph/chats](https://github.com/reglyph/chats), pull requests run
[checks](.github/workflows/checks.yml) without publishing. Both release
channels are **public**. A push can publish after checks pass and the
[planner](scripts/package/release.mjs) selects a version.

| Branch    | Version        | npm tag  | Install                           |
| --------- | -------------- | -------- | --------------------------------- |
| `develop` | `X.Y.Z-beta.N` | `beta`   | `npm install @reglyph/chats@beta` |
| `master`  | `X.Y.Z`        | `latest` | `npm install @reglyph/chats`      |

[Publish to npm](.github/workflows/npm.yml) queues pushes across both
branches. It publishes the same archive the browser and consumer jobs tested.
A failed prerequisite leaves the tags unchanged.

Before integrating a release branch, compare its workflow files and
`scripts/package/{plan,release}.mjs` with the destination branch. Preserve
both release channels and their tests when resolving conflicts. Review the
README, changelog, demo checks and release instructions together.

## One-time setup

1. Allow both `develop` and `master` in the
   [GitHub environment](https://github.com/reglyph/chats/settings/environments)
   named `npm`.
2. In [npm package settings](https://www.npmjs.com/package/@reglyph/chats),
   configure [trusted publishing](https://docs.npmjs.com/trusted-publishers/)
   for GitHub Actions, owner `reglyph`, repository `chats`, workflow
   `npm.yml` and environment `npm`. Allow direct publishing.
3. Confirm that the publish job has `id-token: write` and uses a supported
   Node.js and npm CLI. OIDC authorizes this workflow to publish. Keep
   long-lived npm credentials out of the workflow.

## Choose the next version

The planner uses npm `gitHead` values to identify changes since the highest
stable release. On `develop` it also excludes changes already covered by
the last beta. It considers the entire unpublished batch, including commits
from failed runs. The largest eligible change wins.

| Conventional commit                                                                                        | Before 1.0        | From 1.0          |
| ---------------------------------------------------------------------------------------------------------- | ----------------- | ----------------- |
| `fix:` or `perf:`                                                                                          | Patch             | Patch             |
| `feat:`                                                                                                    | Minor             | Minor             |
| `!` after the type or scope, or a `BREAKING CHANGE:` or `BREAKING-CHANGE:` footer on a conventional commit | Minor             | Major             |
| Other types without a breaking change                                                                      | No automatic bump | No automatic bump |

For example, with `latest` at `0.20.0` and no higher manifest target,
two fixes in one push to `develop` produce `0.20.1-beta.1`. A second
successful fix push produces `0.20.1-beta.2`. A feature starts
`0.21.0-beta.1` and a later fix yields `0.21.0-beta.2`. A docs-only push
with no other pending changes or new target skips publication. Beta
numbers count published versions of that line, even after a tag moves.

A stable version in `package.json` above all published stable versions
sets a minimum target and can trigger a release by itself. On `develop`
this applies when the target also advances the pending beta line.
Check the manifest and lockfile before changing them. For the first
1.0 release, explicitly set `1.0.0` with
`npm version 1.0.0 --no-git-tag-version` and review both files.

CI stamps the package and widget with the selected version and records
`gitHead` in the temporary checkout. It never pushes a version commit.
The same commit can ship first as a beta and later as stable. A rerun
for an already published commit on the same channel skips the upload.

## Prepare a stable release

Create `release/<version>` from `develop`. Review the
[changes since master](https://github.com/reglyph/chats/compare/master...develop)
and update the [changelog](CHANGELOG.md), [README](README.md) and
[documentation](website/src/content/docs/). For a squash merge, use a
Conventional Commit title that represents the largest change. The planner
on `master` sees the resulting commit. A `chore:` squash without a higher
manifest target or other eligible changes can skip publication.

## Test the package

Follow the [contributor setup](CONTRIBUTING.md#run-the-library-locally)
and [pull request checks](CONTRIBUTING.md#before-opening-a-pull-request).
Verify the [documentation build and browser preview](website/README.md#build-and-preview).
Use a clean checkout with Git, tar, Playwright and access to npm.

```sh
npm run test:release
npm run build
npm run pack:release
npm run test:package
npm run test:widget
npm run test:performance
```

Set `REGLYPH_ARCHIVE` to the absolute path of the archive from
`pack:release` before `test:package` and `test:widget` to check the same
bytes. Without it, the consumer tests pack the local build on demand
and the widget tests read `dist/`. The performance tests use `dist/`.
The [example list](scripts/package/examples.mjs) supplies the TypeScript
snippets and interactive examples used by both consumer tests and rehearsal.

For an **unpublished manifest version**, run `npm run rehearse:release`.
The rehearsal builds the first free `-rc.N` and the stable version in
a temporary directory. It checks both archives with React 18.3.1 and
19.1.0, runs the README widget over HTTP and compares file contents.
Only version strings in the manifest and widget may differ.
The npm dry runs check package contents. Only the publish job can verify OIDC.

Inspect `npm-package/rehearsal/checksums.json` for the source commit,
working tree status, SHA-512 archive integrities and SHA-256 script hashes.
To exercise a particular archive, set `REGLYPH_ARCHIVE` to its absolute
path before running `npm run test:widget`. Repeat for both archives.
For CI-selected versions, use the workflow's `npm-package` artifact to verify
the final version.

## Review the integration

Record results against the commit, package integrity, browser, device and
assistive technology used. Keep test messages and accounts synthetic.

- Have another developer install the archive in a clean app and follow
  both quick starts. Confirm that a failed upload keeps the draft.
- Use the [customer and agent demo](examples/README.md#exchange-messages-over-http)
  to test replies. Run the [lost confirmation test](website/src/content/docs/guides/error-handling.md#simulate-a-lost-confirmation)
  and confirm a retry saves only one message.
- In the standalone widget, select a reply before typing, expire the session
  and reconnect. Verify that only the same viewer and conversation recover
  the selection. Check that sign-out clears the previous session.
- Use a keyboard with NVDA or VoiceOver in both themes. Search and open a
  conversation, type a draft and receive a reply. Check that the reply is
  announced once and the draft keeps focus. Use Alt+↑ to reach replies
  and Escape to return. Use **Load older messages** and confirm focus
  stays in the history. Check that old rows are not announced as new.
- On a phone, check typing, sending, retrying and rotating the screen
  with the keyboard open. Keep the editor and send action visible.

Resolve any lost or duplicated messages, cross-session data, broken installs
or focus regressions before release.

## Publish and verify

1. Check the intended branch, planned version and tag before merging.
   For a stable release merge the reviewed release into `master` and bring
   the changes back to `develop`. Follow [GitHub Actions](https://github.com/reglyph/chats/actions/workflows/npm.yml)
   for each exact commit.
2. The publish job checks the tarball's SHA-512, package name, version,
   `gitHead` and public registry settings. It uploads only if the version
   is absent, with an explicit tag. It then verifies the tag, integrity
   and commit in one registry response. A beta must preserve `latest`.
3. Registry visibility can lag. The job polls the registry for up to ten
   minutes without repeating the upload. If verification times out, inspect
   the exact version and both tags before retrying the failed job. If the
   artifact expired, rerun the full workflow. Investigate any mismatch
   before further publication.

### Verify the exact version and provenance

In a fresh test application, set `VERSION` to the full version from the
workflow, including any `-beta.N` suffix. These commands use a POSIX shell.

```sh
VERSION=0.20.0
npm view "@reglyph/chats@$VERSION" version gitHead dist.integrity dist.attestations
npm view @reglyph/chats dist-tags --json
npm install --save-exact "@reglyph/chats@$VERSION"
npm audit signatures
```

Compare `gitHead` with the workflow SHA and `dist.integrity` with the
tested artifact. Check which version each tag selects. For this public
package and public repository, [npm trusted publishing](https://docs.npmjs.com/trusted-publishers/)
generates provenance automatically on GitHub Actions unless disabled.
Use a current npm CLI to [verify signatures and attestations](https://docs.npmjs.com/cli/v11/commands/npm-audit/).
Check that this exact version has an attestation pointing to the expected
repository, workflow and commit. A successful integrity comparison alone
does not verify provenance. A local dry run cannot exercise the publisher.

### Switch the package, examples and site together

- **Preview**. Install the exact beta or tested archive and run the
  [documentation preview](website/README.md#build-and-preview) from its
  source revision. Use the same checkout for `npm run demo` and copy
  [the shadcn files](examples/shadcn/) manually. The stable website,
  registry block and `master` links can still describe the previous line.
- **Stable**. Confirm that an unversioned install selects the intended
  `latest`. In a clean clone of `master`, check the README, both demos
  and all GitHub source links. Build the docs and Storybook from that
  release. Check the staged deployment at its real `/chats/` prefix.
  Follow the React and HTML quick starts and check their deep links.
  Verify the [canonical URLs, sitemap and deployment paths](website/README.md#check-a-deployment-under-chats).
  Exercise Pagefind search, the playground, assets, the 404 page and
  [Storybook](https://docs.reglyph.dev/chats/storybook/). A root-only
  local preview cannot verify production routing.
- Fetch [support-thread.json](https://docs.reglyph.dev/chats/r/support-thread.json).
  Confirm the package range resolves to a published compatible release,
  install the block in a clean shadcn project and send a message.
- For self-hosted widgets, ship `widget.js` and `THIRD_PARTY_NOTICES.txt`
  together under a versioned path. Verify the served bytes,
  `window.ReglyphChats.version`, session, history and first send over HTTPS.
  Repeat the public URL checks after switching traffic.

## Roll back

1. Pause merges into the affected branch. Restore the last working application and
   lockfile. Pin the known-good package version and rebuild if needed.
2. Destroy live widgets and restore the previous script with its compatible
   API. If no compatible script is available, restore a contact link.
3. An npm maintainer can restore the affected channel with
   `npm dist-tag add @reglyph/chats@<version> <tag>`. Substitute the verified
   version and `latest` or `beta`. Verify both tags, restore compatible docs
   and tell consumers which version to pin. Existing lockfiles and semver
   ranges can still select the affected build.
4. Rolling back `latest` stops automatic increments. Review a fix with a
   manifest version above all published stable versions and repeat the
   checks. Moving `beta` leaves its published sequence and history intact.
   Never reuse a published version.
