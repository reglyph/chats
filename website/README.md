# Reglyph Chats documentation

The site uses Astro, Starlight and React. Use Node.js 22.24.0 from
`website/.nvmrc` for the steps below. The library and website have separate
lockfiles. Install both dependency trees from the repository root.

```sh
npm ci
npm exec --no -- playwright install chromium
cd website
npm ci
npm run dev
```

Open the URL printed by Astro. React demos use the library source through
Vite aliases, so no published package or prebuilt library is needed.

For SVG processing, the site overrides `css-what` to 8.1 or later and
`css-select` to 7.x under `svgo@4.1.0` so npm can resolve `domutils@4.1.2`.
Review these overrides when updating SVGO.

## Build and preview

Run these commands from `website/`.

```sh
npm run check
npm run build
npm run test:links
npm run test:preview
npm run preview
```

The link check verifies local routes and anchors, including links from the
package README to the published docs. It checks GitHub file and directory
links against this checkout and compares the shadcn registry block with
[its sources](../examples/shadcn/). Storybook has its own build.

The preview test uses Chromium from the root Playwright installation.
Install the browser once and again after Playwright upgrades. On a clean
Linux host that needs system libraries, use `playwright install --with-deps chromium`
through the same root npm command.

The test switches example variants, checks local times after hydration, retries
a rejected draft, sends a file with a caption and loads older messages
using the keyboard. It also opens both HTTP deep links and verifies that
the Performance demo renders a limited number of rows for 3,000 messages.

To test native navigation in WebKit, run the following from the
repository root after building the site.

```sh
npm exec --no -- playwright install webkit
npm --prefix website run test:preview -- --webkit
```

Both engines exercise the menu, search, history, sample assets, 404 links
and narrow tables. WebKit loads a new document for cross-page links
because swapping in a component demo can terminate the tab. Chromium
also checks that the original menu and its scroll position survive a swap.

Use the preview to test search. Pagefind indexes the final HTML during the
build. The output in `website/dist/` is a static site intended for the root
of a domain. Set `DOCS_SITE` to the public origin before building to generate
a sitemap. Local builds skip the sitemap when the variable is unset.

### Check a deployment under /chats/

The site header and the shadcn registry item use the version in the root
`package.json`. Verify that it matches the package you intend to document.
The [release checklist](../RELEASING.md#switch-the-package-examples-and-site-together)
covers the order of the package, source and website updates.

The public deployment uses `/chats/`. Setting `DOCS_SITE` to a URL ending
in `/chats/` still produces canonical links and a sitemap at the domain
root. Astro's `--base /chats/` sets a prefix for generated URLs, but
root-relative links inside articles, demos and navigation also need to be
handled by the deployment. Check the staged output before switching traffic.

1. Open `/chats/getting-started/installation/` directly and reload it.
   Check its canonical URL and the matching entry in the sitemap.
2. Follow a link to ChatInput, open a code sample and search for MessageList.
   Confirm that the app, fonts, search index and examples load from the
   intended prefix. Test a missing page and follow its recovery links.
3. Open an embedded demo and the separate Storybook build. Fetch
   `/chats/r/support-thread.json` and check the package range.
   A successful HTML response from a fallback route is invalid here.

## Edit the docs

- Edit guides in `src/content/docs/` and sidebar groups in `astro.config.mjs`.
  Use Markdown for articles with HTML and MDX for React or Astro examples.
- The [package README](../README.md#components-and-styling) sets the
  component list and sidebar order. Add each new export to
  [the API index](src/content/docs/guides/api-reference.md). Edit each component's README to update
  the page itself. See [Avatar](../src/components/Avatar/README.md).
- Start with a one-sentence summary and `## Usage`. Show the smallest
  useful example using public imports. Include `## API Reference` on every
  component page with **Prop**, **Type**, **Default** and **Description**
  columns. Mark required inputs as **Required**. Put each compound part in
  its own table. `npm run check` verifies declared props and required flags.
  On narrow screens the site uses a compact layout for these four columns.
  For other tables it repeats the original column heading above each value.
  Use short, descriptive headings and check the result at 320 pixels.
- Add the working example in `src/examples/ComponentName.tsx` and register
  its variants in `src/components/ComponentDemo.tsx`. The **View code**
  panel displays the same file with the public stylesheet import.
- Give complete TypeScript snippets a filename such as
  `title="Inbox.tsx"` on the opening `tsx` fence and register them in
  [the example list](../scripts/package/examples.mjs). From the repository
  root, run `npm run build` and `npm run test:package` to compile the guide
  snippets, both README chats and the component examples against the npm
  archive on React 18 and 19. The named README blocks must match
  [LocalChat](src/examples/LocalChat.tsx) and [QuickChat](../examples/tanstack-ws/QuickChat.tsx).
  The examples also compile with `exactOptionalPropertyTypes` and `noImplicitReturns`.
  The consumer supplies a typed `buttonVariants` declaration for the shadcn
  example. Check the actual generated button module in a shadcn app.
- Edit [CHANGELOG.md](../CHANGELOG.md) for release notes.

The component MDX files, changelog page and `public/demos/` are generated
at startup and before builds. After changing their sources, restart the
dev server or run `npm run prepare:docs` in another terminal. Keep manual
edits outside these generated files.

## Interactive examples

The [documentation playground](playground) owns its React application,
editor and sample data. Run `npm run build:playground` in this directory
to produce `public/demos/playground/`. The [static HTML demo](src/examples/widget.html)
loads the widget with an [in-memory adapter](public/widget-demo.js).
Open support, send a local message and press **Escape** to check focus recovery.

The HTTP tab links to the [local example](../examples/tanstack-ws/README.md).
Follow the [setup guide](src/content/docs/guides/connecting-your-api.md#run-the-local-demo)
to send a message from the README and receive it in the agent view.
