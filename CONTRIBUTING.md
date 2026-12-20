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

## Checking the distribution

```sh
npm run build
npm run test:package
npm run test:package -- --legacy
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

## Before opening a PR

Run `npm run typecheck`, `npm run lint`, `npm run test:coverage` and
`npm run build-storybook`. Use Conventional Commits such as
`fix(image): preserve the forwarded ref`. The hooks run read-only lint
checks and validate the message with the project's commitlint configuration.

Describe the user-visible change, public types and styling impact. Include
the commands you ran, evidence for visual changes and the steps to reproduce
any bug. Use synthetic fixtures. For dependency updates, run
`npm run lint:security` and review the full npm audit report.
The glob override is scoped to the current Storybook docgen plugin.
Remove it when the plugin accepts the patched glob version directly.
