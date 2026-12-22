# Pre-release refactor of Reglyph Chats 0.19.0

The local working tree is based on `ee1bd1e`. This report covers automated
checks of the refactor. The independent installation, contribution, device,
screen reader and final CI checks in the [release checklist](../RELEASING.md)
remain open. No version was published.

## Where the code lives

| Responsibility                                                            | Location                                                                     |
| ------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Component implementation, local hooks, helpers, styles, stories and tests | [src/components](../src/components)                                          |
| Common data contracts and React-independent transport types               | [src/types](../src/types)                                                    |
| Utilities and UI shared by multiple components                            | [src/shared](../src/shared)                                                  |
| Sessions, history, read receipts, uploads and message reconciliation      | [src/client](../src/client)                                                  |
| Standard HTTP transport, response validation and custom adapter checks    | [src/adapters](../src/adapters)                                              |
| Script initialization, registry, Shadow DOM and support panel             | [src/widget](../src/widget)                                                  |
| Theme tokens, Sass mixins and the single CSS entry                        | [styles](../styles)                                                          |
| Documentation editor and examples                                         | [website/playground](../website/playground)                                  |
| Landing editor, local server, HTTP clients and cross-client tests         | [reglyph/landing](https://github.com/reglyph/landing/tree/master/playground) |

Use `npm run dev` for component development in Storybook. The documentation
builds its editor from its own sources. The landing build consumes the public
package. Only the local demo mode starts the in-memory service.

## Compatibility and packaging

The package kept its three entry points, 32 JavaScript exports and 95 names
in the TypeScript declarations. The old and new declaration types were
assignable in both directions. The widget and the React entry were tested
from the packed distribution.

| Asset                    |  Before |   After |
| ------------------------ | ------: | ------: |
| `styles.css`, bytes      |  38,589 |  37,840 |
| `styles.css`, gzip bytes |   6,631 |   6,562 |
| `widget.js`, bytes       | 262,491 | 262,301 |
| `widget.js`, gzip bytes  |  80,851 |  81,046 |

The archive contains one stylesheet. It excludes the editor, demo clients
and server. Package checks reject additional CSS files, demo paths and
synthetic protocol markers in the script. The UI entry has no transport.

## Verification

| Check                                              | Result                                                                               |
| -------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Component, client, adapter and widget unit tests   | 216 passed, 91.64% line coverage and 85.91% branch coverage                          |
| Storybook                                          | 83 passed                                                                            |
| Playwright component tests on Linux                | 66 passed in WSL using the existing snapshots                                        |
| Documentation browser tests                        | 111 passed                                                                           |
| Packaged standalone widget                         | 9 passed                                                                             |
| Release scripts                                    | 7 passed                                                                             |
| Landing HTTP contract                              | 34 passed                                                                            |
| Landing playground, widget and Next.js integration | 180, 30 and 15 passed respectively                                                   |
| Documentation preview and links                    | 63 example variants, 20 interactive references and 252 internal destinations checked |

Library, widget, Storybook, documentation and Next.js builds passed.
Type checks, performance budgets and both library and documentation npm
audits passed. Astro reported a deprecated `keyCode` hint in the IME
fallback. Next.js lint retained its existing Google Tag Manager warning.

`npm run rehearse:release` built `0.19.0-rc.0` and `0.19.0` from a clean
dependency installation. Both passed consumer checks with React 18.3.1
and 19.1.0, widget delivery and npm publication dry runs. The legacy 0.2.0
fixture passed with React 19.1.0. The stable archive matched the locally
tested archive byte for byte. The working tree was uncommitted, so use the
release workflow to verify the final commit and its archive integrity.
