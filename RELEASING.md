# Releasing @reglyph/chats

A push to `master` in `reglyph/chats` starts
[Publish to npm](.github/workflows/npm.yml). Pull requests and pushes to
`develop` run [checks](.github/workflows/checks.yml) without publishing.
The publish job uses the same archive the browser and consumer jobs tested.

## One-time setup

1. Configure the [GitHub environment](https://github.com/reglyph/chats/settings/environments)
   named `npm` to allow deployments from `master`.
2. Configure a [trusted publisher](https://docs.npmjs.com/trusted-publishers/)
   in the settings for [@reglyph/chats](https://www.npmjs.com/package/@reglyph/chats).
   Select GitHub Actions, owner `reglyph`, repository `chats`, workflow
   `npm.yml` and environment `npm`. Allow direct publishing.
3. Confirm that the publish job has `id-token: write`. It authenticates
   with OIDC. Keep npm tokens out of the workflow.

## Prepare a version

Create `release/<version>` from `develop`. Review the
[changes since master](https://github.com/reglyph/chats/compare/master...develop)
and update the [changelog](CHANGELOG.md), [README](README.md) and
[documentation](website/src/content/docs/).

The manifest and lockfile set the starting version for a release line.
For a new line, run a command such as `npm version 0.20.0 --no-git-tag-version`.
The [version planner](scripts/package/release.mjs) uses that version when
it exceeds every stable release on npm. For subsequent pushes on the
same line, it increments the highest stable patch. CI stamps the version
and `gitHead` in its checkout before building. It leaves the repository
version unchanged. Re-running a published commit skips the upload.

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
For automatic patches, use the workflow's `npm-package` artifact to verify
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

1. Merge the reviewed release into `master` and bring the changes back
   to `develop`. Watch [GitHub Actions](https://github.com/reglyph/chats/actions/workflows/npm.yml)
   for the exact commit. All checks must pass before publishing.
2. The workflow verifies the archive name, version, commit and SHA-512,
   uploads it to npm, then checks the registry response. If an upload
   was interrupted, check the registry before retrying. Re-run the full
   workflow if its artifacts have expired.
3. Substitute the version reported by CI in these commands. Compare
   `gitHead` and `dist.integrity` with the workflow commit and artifact.

```sh
npm view @reglyph/chats@0.20.0 version gitHead dist.integrity
npm view @reglyph/chats dist-tags
```

Install that exact version in a clean app and try the README. For self-hosted
widgets, serve `widget.js` and `THIRD_PARTY_NOTICES.txt` together at a
versioned path. Verify the served bytes and `window.ReglyphChats.version`
before switching traffic.

## Roll back

1. Pause merges into `master`. Restore the last working application and
   lockfile. Pin the known-good package version and rebuild if needed.
2. Destroy live widgets and restore the previous script with its compatible
   API. If no compatible script is available, restore a contact link.
3. An npm maintainer can restore the default by substituting the verified
   version in `npm dist-tag add @reglyph/chats@<version> latest`.
   Check `dist-tags` and tell consumers which version to pin.
   Existing lockfiles and semver ranges can still select the affected build.
4. Rolling back `latest` stops automatic patch increments. Set a reviewed
   fix to a version above every published stable version and repeat the
   checks. Never reuse a published version.
