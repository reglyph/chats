# Contributing

Use Node from `.nvmrc` and npm. Start a `feature/<topic>` branch from
`develop`. Submit the feature back to `develop` with its tests and usage
example. Keep releases on `release/<version>` and merge approved releases into
`master` and back into `develop`. Use `hotfix/<topic>` from `master` for
a production fix and include it in both long-lived branches.

```sh
npm ci --no-audit
npm run lint:security
npm run playwright:install
npm start
```

Open **Components → ChatContainer → Themes** in Storybook to compare
four independent conversations. The browser command installs all three
engines with their system dependencies. CI uses Ubuntu 24.04 for native
Playwright 1.57 runs. For Storybook alone install Chromium with
`npm exec --no -- playwright install --with-deps chromium`.

Open [First message](http://localhost:6006/?path=/story/components-chatcontainer--first-message)
to see a keyboard send in a narrow dark panel. Select **Interactions**
to replay the assertions. The [website guide](website/README.md) explains
how to edit the API tables and check the live examples using the website's
own Node version and lockfile.

Run `npm run dev` for the [interactive playground](examples/playground).
Keep its React and CSS imports public. The [Vite config](vite.playground.config.ts)
maps the package name and stylesheet to their source entry points during
development. `npm run build:playground` builds both HTML pages into
`examples/playground/dist` separately from the distributable package.

For two independent HTTP clients, run `npm run demo` and follow the
[exchange walkthrough](README.md#exchange-messages-over-http). Keep transport
and state in [integration/reference](integration/reference), synthetic
fixtures in [examples/api](examples/api) and browser behavior in components.
Verify both formats with `npm run test:unit -- integration` and
`npm run test:e2e -- exchange.spec history.spec content.spec inbox.spec support.spec`.
These tests use separate
ports from the development demo. No production service or credentials are required.

## Language and visual identity

Write all project text in English. This includes documentation, comments,
public API descriptions, examples, Storybook stories, playgrounds, test
fixtures, commit messages, error messages and accessible labels.
Use English for document language tags and demo formatting. Keep the
library ready for localization. Applications supply their own copy,
formatters and text direction, and user messages can be in any language.

Use the [Reglyph website](https://reglyph.tech/) and the
[organization profile](https://github.com/reglyph) as references for
playground visuals. Keep branding, demo fonts and page-level styles in
the example. The library ships its own minimal, customizable themes.

## Working on one component

Start with [Image](src/components/Image). Keep rendering, public types,
the BEM helper and Sass together. Add the public exports through
`src/components/index.ts`, styles through `src/components/_index.scss`,
a README, stories and tests next to the implementation.
Keep the README short. Start with one sentence and a `## Usage` example using
public imports. Always include `## API Reference` with a table of props,
types, defaults and descriptions. Mark required props as **Required** and
document compound parts separately.
Use explicit `.js` paths for relative imports and re-exports in the library.
The emitted declarations must work with both bundler and NodeNext resolution.

```sh
npm run test:unit -- src/components/Image
npm run test:stories -- Image
npm run playwright:docker -- --grep Image
```

Unit tests run in jsdom. Storybook uses Chromium and checks accessibility.
[Visual tests](playwright/README.md) run in Linux Docker. Review snapshot
changes separately and attach the comparison to your PR.

### First contribution exercise

Work in a disposable branch from `develop`. Start with
[Avatar](src/components/Avatar). Add a shape variant, render it with a
failed image and a custom fallback and preserve the accessible name.
Update the props table and add a story under `__stories__`. Check that a
forwarded ref still points to the outer span after the image fails.
Add a component screenshot following the [Image test](src/components/Image/__tests__/Image.visual.test.tsx).

```sh
npm run test:unit -- src/components/Avatar/
npm run test:stories -- Avatar
npm run playwright:docker -- --grep Avatar
```

The first screenshot check should fail on the missing reference. Inspect
the result, then run `npm run playwright:docker:update -- --grep Avatar`
for the intended baseline and repeat the normal check. Attach the reviewed
PNG changes, commands and any confusing steps. Keep practice variants on
the trial branch until a maintainer agrees to the public API change.

Report bugs with a [small reproduction](.github/ISSUE_TEMPLATE/bug_report.md).
Use the [private reporting instructions](.github/SECURITY.md) for security issues.

## Checking the distribution

```sh
npm run build
npm run test:package
npm run test:package -- --legacy
npm run test:performance
npm run playwright:install
npm run test:widget
npm run test:e2e
```

The package check installs the actual tarball in temporary Vite projects
outside the repository. Pass `-- 18.3.1` or `-- 19.1.0` to test one pair.
The same JSX fixture runs against the local archive and, via `--legacy`,
the published 0.2.0 package. These checks require registry access and
Chromium. The widget and playground suites run in all three browser
engines. Their reports are in `playwright/report-widget/` and
`playwright/report-e2e/` respectively.

Build the nested playground with `npm run build:landing`. The
[landing checks](playwright/README.md#landing-integration) require the
separate landing checkout. Keep both generated builds out of commits.
The package test checks NodeNext without Vite’s global CSS declaration,
bundler resolution, SSR and browser interactions. Run it from a fresh build.

See the [release checklist](RELEASING.md) for a clean rehearsal of both
archives, the one-tag installation, human checks and rollback.

## Publishing @reglyph/chats

[Publish to npm](.github/workflows/npm.yml) runs on pushes to `master`
in `reglyph/chats`. It waits for the [checks](.github/workflows/checks.yml)
on the same commit, including the React 18 and 19 consumers, Storybook,
unit, browser and visual tests. Pull requests and `develop` build and test
the package without permission to publish it.

### One-time setup

1. In [GitHub environments](https://github.com/reglyph/chats/settings/environments)
   create `npm`. Under deployment branches and tags allow only the branch
   `master`. Keep the release workflow and branch under maintainer review.
2. When the first release is ready, open the settings for
   [@reglyph/chats](https://www.npmjs.com/package/@reglyph/chats). Add a
   [trusted publisher](https://docs.npmjs.com/trusted-publishers/) for
   **GitHub Actions**. Use owner `reglyph`, repository `chats`, workflow
   filename `npm.yml` and environment `npm`. Allow direct `npm publish`.
   The job uses OIDC without an npm token or dist-tag management.
   npm requires a first successful publish within two days of setup.
3. Before merging the first release, confirm the old pnpm
   `.github/workflows/publish.yml` is absent from the merge result.
   After the first successful OIDC release, retire the old `NPM_TOKEN`
   if no other process uses it.

### Release and recovery

Set the first version of each stable release line in `package.json` and
`package-lock.json`. The current line starts at `0.19.0`. Use
`npm version 0.20.0 --no-git-tag-version` for a future minor, for example.
Update the changelog with changes since the previous release.

Each successful push to `master` publishes the requested version if it
is newer than npm. Otherwise CI increments the patch in the same line.
The version and commit SHA are set in the runner before building the widget.
CI never pushes version commits back to the repository. Check the registry
for the exact patch a user installed.

To inspect a candidate locally, run the following from the repository root.

```sh
npm run test:release
npm run build
npm run pack:release
npm run test:package
```

The `npm-package` artifact contains the tested tarball. The publish job
checks its SHA-512 integrity, name, version and commit before sending it
to npm. The job compares npm's `dist.integrity` and `gitHead` with that
artifact after upload. Re-running an already published commit leaves it
alone. If a failed job's artifact has expired, re-run the entire workflow.

For a regression, stop new pushes and pin consumers to the last working
version. A maintainer can move `latest` back with
`npm dist-tag add @reglyph/chats@<known-good-version> latest` after
substituting the verified version. Restore the matching hosted `widget.js`
separately. For 0.2.0 remove the tag and restore a contact link.
A rollback of `latest` stops automatic patch increments. To resume,
set the reviewed fix to a version above every published stable version
and merge it to `master`. Never reuse a published version.

## Before opening a PR

Run `npm run typecheck`, `npm run lint`, `npm run test:coverage` and
`npm run build-storybook`. Use Conventional Commits such as
`fix(image): preserve the forwarded ref`. The hooks run read-only lint
checks and validate the message with the project's commitlint configuration.

Describe the user-visible change, public types and styling impact. Include
the commands you ran, evidence for visual changes and the steps to reproduce
any bug. Use synthetic fixtures. For dependency updates, run
`npm run lint:security` and `npm --prefix website audit`. Review both reports.
[Dependabot](.github/dependabot.yml) proposes weekly version updates for
the two npm trees and GitHub Actions against `develop`. Review security
updates separately on the default branch. Check the target branch before
merging any dependency PR.
The glob override is scoped to the current Storybook docgen plugin.
Remove it when the plugin accepts the patched glob version directly.
