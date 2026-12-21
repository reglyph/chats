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

Run `npm run playwright:install` once. Then run `npm run test:e2e` to build
both [playground pages](../examples/playground) and test them in Chromium,
Firefox and WebKit. Playwright starts its own preview at `http://localhost:4189`
and the local API at `http://127.0.0.1:4192`. Leave both ports available.
The [exchange tests](e2e/exchange.spec.ts) use separate browser contexts,
both wire formats and a synthetic room per test and engine. The
[history tests](e2e/history.spec.ts) cover page joins, delayed media,
scroll anchoring and read receipts.

```sh
npm run test:e2e -- --project=chromium
npm run test:e2e -- --grep 320px
```

The [E2E suite](e2e/playground.spec.ts) checks independent drafts,
custom content, error recovery, keyboard interaction, layout and focus.
IME handling is exercised with synthetic composition events. A physical
keyboard and device check is still needed before release. See
`playwright/report-e2e/index.html` for the report. Traces from failures
go to `playwright/test-results-e2e/`.

Use `npm run test:e2e -- inbox.spec content.spec support.spec --workers 3`
for conversation switches, reply and upload races, minimized support and
focus restoration. The tests hold real responses to control their ordering.
Run `npm run build` and `npm run test:widget` separately. The widget suite
builds the React agent with the ESM and CSS from the npm archive and serves
both plain HTML examples with that archive's `widget.js` under a nonce policy.
Set `REGLYPH_ARCHIVE` to an absolute tarball path to use a specific candidate.
The [accessibility checks](widget/accessibility.spec.ts) exercise both themes,
keyboard recovery and a simulated visual viewport change in all three engines.
Chromium also runs axe on the connection error and the loaded conversation.
The widget suite uses the same
4189 and 4192 ports as the playground E2E suite. Run them sequentially.
[Exchange](widget/exchange.spec.ts) pairs two visitors with a React agent
over real HTTP. [Lifecycle](widget/lifecycle.spec.ts) checks session
boundaries, cancellation and repeated SPA navigation.

## Landing integration

Run `npm run demo` in a sibling `reglyph-landing` checkout with the
[playground integration](../README.md#run-the-playground-inside-the-reglyph-landing-page).
It builds the nested site and serves it at `http://127.0.0.1:5188/playground`
with a separate API on port 4193. Run `npm run test:landing` here to check
the deep link, lazy assets, custom styles, cross-client file exchange and
the static fallback on another hostname. Open `playwright/report-landing/index.html`
for results. CI builds the nested assets independently of the external site.
