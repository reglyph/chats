# Visual component tests

The reference images are Linux screenshots for Chromium, Firefox and WebKit.
Run from the repository root with Node and a running Linux Docker engine.

```sh
npm run playwright:docker
npm run playwright:docker -- --project=chromium --grep Image
```

The runner reads the Playwright version from the root lock and builds a matching
Noble image. It uses the Node version from `.nvmrc`, its bundled npm and
DejaVu Sans for the conversation baselines. Docker reuses the install
layer until the runtime or manifests change. Source,
styles and tsconfig are mounted read-only during checks. The container uses
its own dependencies. There is no shared node_modules volume or shell dependency.

Inspect `playwright/report-docker/index.html` and `playwright/test-results/`
after a failure. A missing image fails the check. To accept an intentional
change, update the affected tests, review the PNG diff and run the checks again.

```sh
npm run playwright:docker:update -- --grep Image
npm run playwright:docker
```

Place tests next to their component in `__tests__/*.visual.test.tsx`. Use a
local fixture, a stable size and a descriptive test name. Playwright writes
references to the component's `__snapshots__` only in update mode. See
[Image](../src/components/Image/__tests__/Image.visual.test.tsx).

For debugging outside Docker use `npm run playwright:install` followed by
`npm run playwright -- --project=chromium`. Local reports go to
`playwright/report/`. Other operating systems require their own platform
images and will fail on missing references. Commit only the Linux references.

## Playground browser tests

Run `npm run playwright:install` and `npm --prefix website ci` once.
`npm run test:e2e` builds the [documentation playground](../website/playground)
and opens it on port 4187 in Chromium, Firefox and WebKit. The suite
checks independent drafts, media, keyboard handling, error recovery,
layout and focus. See `playwright/report-e2e/index.html` for results.

## Standalone widget

Run `npm run build` and `npm run test:widget`. Set `REGLYPH_ARCHIVE` to an
absolute archive path to test the packaged script. [Browser fixtures](widget/fixture.ts)
intercept requests within each page. The suite checks mounting, sending,
cancellation and [SPA navigation](widget/lifecycle.spec.ts).

## Landing integration

The [landing playground](https://github.com/reglyph/landing/tree/develop/playground) has its own lockfile and Playwright
configuration. Install the candidate archive there. Run `npm test` for the
HTTP contract and `npm run test:e2e` and `npm run test:widget` sequentially
for real exchanges across clients, both wire formats and plain HTML pages.
`npm run test:landing` starts a local Next.js site and checks deep links,
nested assets, navigation, file exchange and the public fallback.
