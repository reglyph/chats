# Contributing

Use Node from `.nvmrc` and npm. Start a `feature/<topic>` branch from
`develop`. Submit the feature back to `develop` with its tests and usage
example. Keep releases on `release/<version>` and merge approved releases into
`master` and back into `develop`. Use `hotfix/<topic>` from `master` for
a production fix and include it in both long-lived branches.

```sh
npm ci
npm exec -- playwright install chromium
npm start
```

Open **Components → Image** in Storybook. On Linux, add `--with-deps` to
the browser installation if system libraries are missing.

## Working on one component

Start with [Image](src/components/Image). Keep rendering, public types,
the BEM helper and Sass together. Add the public exports through
`src/components/index.ts`, styles through `src/components/_index.scss`,
a README, stories and tests next to the implementation.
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
```

The package check installs the actual tarball in temporary Vite projects
outside the repository. Pass `-- 18.3.1` or `-- 19.1.0` to test one pair.
The legacy command installs the published 0.2.0 separately. These checks
require registry access and Chromium. The widget suite uses all three browser
engines and writes its own report to `playwright/report-widget/`.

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
