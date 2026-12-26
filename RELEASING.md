# Releasing @reglyph/chats

[Publish to npm](.github/workflows/npm.yml) runs on pushes to two branches.
Pull requests run [checks](.github/workflows/checks.yml) without publishing.

| Branch    | npm tag  | Install                           |
| --------- | -------- | --------------------------------- |
| `develop` | `beta`   | `npm install @reglyph/chats@beta` |
| `master`  | `latest` | `npm install @reglyph/chats`      |

Both tags are public. The workflow queues pushes across both branches and
publishes the archive tested by the consumer and browser jobs. A failed
check leaves both tags unchanged.

## One-time setup

1. Configure the [GitHub environment](https://github.com/reglyph/chats/settings/environments)
   named `npm` to allow deployments from `master` and `develop`.
2. Configure a [trusted publisher](https://docs.npmjs.com/trusted-publishers/)
   in the settings for [@reglyph/chats](https://www.npmjs.com/package/@reglyph/chats).
   Select GitHub Actions, owner `reglyph`, repository `chats`, workflow
   `npm.yml` and environment `npm`. Allow direct publishing.
3. Confirm that the publish job has `id-token: write`. It authenticates
   with OIDC. Keep npm tokens out of the workflow.

## Choose the next version

The [version planner](scripts/package/release.mjs) reads the published
`gitHead` values from npm and checks the unpublished Git history. The largest
change in the batch determines the next version.

| Conventional commit                                         | Before 1.0 | From 1.0 |
| ----------------------------------------------------------- | ---------- | -------- |
| `fix:`, `perf:`                                             | Patch      | Patch    |
| `feat:`                                                     | Minor      | Minor    |
| `!` after the type or scope, or a `BREAKING CHANGE:` footer | Minor      | Major    |
| Other types without a breaking change                       | Skip       | Skip     |

With `latest` at `0.19.1`, two fixes on `develop` produce `0.19.2-beta.1`
and `0.19.2-beta.2`. A feature starts `0.20.0-beta.1`. A subsequent fix
produces `0.20.0-beta.2`. A documentation-only push after that beta skips
publication. Unreleased changes from a failed run remain eligible.

CI stamps the package and widget in a temporary checkout. It never pushes
version commits. Retrying a published commit skips the upload. A commit
tested as a beta can still ship on `master` as a stable release.

## Prepare a stable release

Create `release/<version>` from `develop`. Review the
[changes since master](https://github.com/reglyph/chats/compare/master...develop)
and update the [changelog](CHANGELOG.md), [README](README.md) and
[documentation](website/src/content/docs/).

For a squash merge, use a Conventional Commit title that represents the
largest change, such as `feat(chat): add reactions`. The resulting commit
is what the planner sees on `master`. A squash with only a `chore:` title
and no version change skips publication.

**The first 1.0 release is manual.** When the team approves it, run
`npm version 1.0.0 --no-git-tag-version` and include `package.json` and
`package-lock.json` in the reviewed release. A manifest version above
all stable releases sets a minimum target. On `develop` it can prepare
`1.0.0-beta.1`. Only `master` can publish `1.0.0`.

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
For automatic versions, use the workflow's `npm-package` artifact to verify
the final version.

## Review the integration

Record results against the commit, package integrity, browser, device and
assistive technology used. Keep test messages and accounts synthetic.

- Have another developer install the archive in a clean app and follow
  both quick starts. Confirm that a failed upload keeps the draft.
- Use the [visitor and agent demo](examples/README.md#exchange-messages-over-http)
  to test replies, lost confirmations, retries and sign-out. Confirm that
  retries never duplicate a message and that changing users clears the
  previous session.
- Use a keyboard with NVDA or VoiceOver in both themes. Search and open a
  conversation, type a draft and receive a reply. Check that the reply is
  announced once and the draft keeps focus. Use Alt+↑ to reach replies
  and Escape to return. Loading older history should stay quiet.
- On a phone, check typing, sending, retrying and rotating the screen
  with the keyboard open. Keep the editor and send action visible.

Resolve any lost or duplicated messages, cross-session data, broken installs
or focus regressions before release.

## Publish and verify

1. Merge the reviewed release into `master` and bring the changes back
   to `develop`. Watch [GitHub Actions](https://github.com/reglyph/chats/actions/workflows/npm.yml)
   for the exact commit. All checks must pass before publishing.
2. The workflow verifies the archive name, version, commit and SHA-512,
   uploads it to npm with an explicit tag, then verifies the tag, commit
   and integrity in the registry. A beta must preserve `latest`. npm can
   acknowledge an upload before the package is visible. The job polls the
   registry for up to ten minutes without repeating the upload. If the check
   times out, confirm the version is visible before retrying the failed job.
   Re-run the full workflow if its artifacts have expired.
3. Substitute the version reported by CI in these commands. Compare
   `gitHead` and `dist.integrity` with the workflow commit and artifact.

```sh
npm view @reglyph/chats@beta version gitHead dist.integrity
npm view @reglyph/chats@latest version gitHead dist.integrity
npm view @reglyph/chats dist-tags
```

Install that exact version in a clean app and try the README. For self-hosted
widgets, serve `widget.js` and `THIRD_PARTY_NOTICES.txt` together at a
versioned path. Verify the served bytes and `window.ReglyphChats.version`
before switching traffic.

## Roll back

1. Pause merges into the affected branch. Restore the last working application and
   lockfile. Pin the known-good package version and rebuild if needed.
2. Destroy live widgets and restore the previous script with its compatible
   API. If no compatible script is available, restore a contact link.
3. An npm maintainer can restore the affected channel by substituting the
   verified version and tag in `npm dist-tag add @reglyph/chats@<version> <tag>`.
   Check `dist-tags` and tell consumers which version to pin.
   Existing lockfiles and semver ranges can still select the affected build.
4. Rolling back `latest` stops automatic increments. Set a reviewed
   fix to a version above every published stable version and repeat the
   checks. Never reuse a published version.
