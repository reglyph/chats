# 0001 · Deliver React UI and a standalone script from one source tree

The starting points are `develop@76e1891`, [PR #3](https://github.com/reglyph/chats/pull/3)
and [npm 0.2.0](https://registry.npmjs.org/@reglyph%2fchats/0.2.0).
The older playground on master is a useful consumer example. Keep the current
`src/components` layout, public barrels, forwarded refs, Sass and `rg-` names.

## Two consumers

| Consumer          | Build                                                                | Ownership                                                                                                                                                              |
| ----------------- | -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| React application | ESM, declarations and an explicit `@reglyph/chats/styles.css` import | The app owns React, data, requests and state. Components receive props and report events. No DOM access or network client on import.                                   |
| HTML page         | One classic IIFE, `widget.js`                                        | Bundle production React, React DOM, JSX runtime, assets and CSS. Mount only from the script entry, isolate styles in a shadow root and remove the instance on destroy. |

Using the ESM entry for a classic script would require a loader and peer
resolution on the host. Bundling that same runtime into the React entry would
duplicate React and tie the library to the wrong JSX runtime. Keep React and
all React subpaths external for ESM. Develop on 18.3.1 and exercise the packed
result with the matching React and DOM pairs 18.3.1 and 19.1.0.

## Compatibility and release gates

- [The legacy fixture](../../scripts/package/legacy.tsx) covers named and
  compound exports from 0.2.0. It runs against the published package. Run
  it against the new package too when Message returns in T07.
- M0 exposes Image. It does not yet replace 0.2.0. Consumers moving to the
  future release must import compiled CSS explicitly. Existing internal paths,
  global font rules and the old appearance are outside the compatibility promise.
- Integrate #3 into the develop line while retaining the newer dependency lock.
  Review [#1](https://github.com/reglyph/chats/pull/1) against master only
  after T07. The old master workflow publishes on push. Keep it removed,
  keep the development package private and verify the resulting workflows
  before merging. No release from M0 or from the local 0.0.3 version.
- Script API, production distribution and adapter support are separate M5
  decisions. M0 only tests the installation and lifecycle assumptions.
