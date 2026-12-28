# Contributing to Reglyph Chats

Start a `feature/<topic>` branch from `develop` and open a pull request
against `develop`. Use `hotfix/<topic>` from `master` for a production fix
and bring it back to `develop`. The [release workflow](RELEASING.md) publishes
eligible changes from `develop` under `beta` and from `master` under `latest`.

Report bugs with a [small reproduction](.github/ISSUE_TEMPLATE/bug_report.md).
Follow the [private reporting instructions](.github/SECURITY.md) for security issues.

## Run the library locally

Use the Node.js version in [.nvmrc](.nvmrc) and npm. From the repository root, run

```sh
npm ci
npm start
```

Open [First message](http://localhost:6006/?path=/story/components-chatcontainer--first-message)
in Storybook and select **Interactions** to replay the keyboard test.
The **Themes** story shows four independently styled conversations.
`npm run dev` also starts Storybook.

For browser tests, run `npm run playwright:install`. For the documentation
site and its playground, use the [website instructions](website/README.md).
The site has its own Node version and lockfile.

## Find the code

| Area                                                   | Source                           |
| ------------------------------------------------------ | -------------------------------- |
| React components, examples, tests and component styles | [src/components](src/components) |
| Public message, attachment and transport types         | [src/types](src/types)           |
| Shared UI, hooks and helpers                           | [src/shared](src/shared)         |
| Session, history, delivery and file state              | [src/client](src/client)         |
| HTTP and custom adapters, response validation          | [src/adapters](src/adapters)     |
| Standalone script, instance registry and panel         | [src/widget](src/widget)         |
| Theme tokens and CSS entry                             | [styles](styles)                 |
| Documentation and interactive examples                 | [website](website)               |

## Run the chat demo

After `npm ci`, run `npm run demo` in this repository. Open the
[HTTP example](http://127.0.0.1:4192/quick) and the
[agent view](http://127.0.0.1:4192/?as=agent) in separate tabs. The
[example server](examples/tanstack-ws/README.md) connects both to the same
in-memory history. Use [both views](http://127.0.0.1:4192/) to try replies
in either direction. Stop the server with Ctrl+C.

This example uses a text-only API. The [standalone widget](website/src/content/docs/html-widget/http-api.md)
has its own protocol for sessions, history, uploads and read receipts.

## Change a component

Use [Image](src/components/Image) as a small example. Keep the component,
types, BEM helper, Sass, stories and tests together. Move helpers to
`src/shared` when more than one component needs them. Use explicit `.js`
paths for relative imports so the declarations work with NodeNext.

1. For a new component, update [public exports](src/components/index.ts)
   and the [Sass entry](src/components/_index.scss).
2. Document the public imports and props in the component README.
   The [documentation generator](website/scripts/content.mjs) reads the
   [component list](README.md#components-and-styling) and validates API
   tables against the declarations.
3. Add a story and a test for the behavior. For a visual change, review
   [Linux snapshots](playwright/README.md) in all three browser engines.

```sh
npm run test:unit -- src/components/Image
npm run test:stories -- Image
npm run playwright:docker -- --grep Image
```

Write public copy, examples, documentation, comments and commit messages
in English. Keep user-facing labels and formatting customizable. Use
synthetic messages, accounts and files for tests and screenshots.

## Before opening a pull request

```sh
npm run typecheck
npm run lint
npm run test:coverage
npm run build
npm run build-storybook
npm run test:stories
```

For packaging or integration changes, also run the relevant checks below.

| Command                     | Coverage                                                                           |
| --------------------------- | ---------------------------------------------------------------------------------- |
| `npm run test:package`      | Clean React 18 and 19 installs, TypeScript, SSR, bundling and browser interactions |
| `npm run test:performance`  | Bundle sizes, long histories, inbox rendering and widget teardown                  |
| `npm run test:widget`       | Packaged script when `REGLYPH_ARCHIVE` is set, otherwise the local build           |
| `npm run test:e2e`          | Documentation playground after `npm --prefix website ci`                           |
| `npm run playwright:docker` | [Component screenshots](playwright/README.md) in Linux Docker                      |

After setting up the demo, run `npm --prefix examples/tanstack-ws run check`
and `npm --prefix examples/tanstack-ws test` to verify both transports.
The test uses Playwright Chromium on a separate local port.

Use [the website's Node version and browser setup](website/README.md)
for the playground. For dependency changes, check all three lockfiles.

```sh
npm audit
npm --prefix website audit
npm --prefix examples/tanstack-ws audit
```

The CI audit job and Dependabot npm entries cover the root and website.
Check the TanStack demo separately and record its result in the pull request.

Use Conventional Commits such as `fix(image): preserve the forwarded ref`.
The hooks run lint and validate the commit message. Describe what changed
for users and list the tests you ran. Include screenshots for visual changes
and explain any changes to the public API. Before merging, check the target
branch and squash title. Both npm release channels are public.
