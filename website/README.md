# Reglyph Chats documentation

The site uses Astro, Starlight and React. Use Node.js 22.17.0 from the
repository's `.nvmrc`. The library and website have separate lockfiles.
Install both dependency trees from the repository root.

```sh
npm ci
cd website
npm ci
npm run dev
```

Open the URL printed by Astro. React demos use the library source through
Vite aliases, so no published package or prebuilt library is needed.

## Build and preview

Run these commands from `website/`.

```sh
npm run check
npm run build
npm run test:links
npm run preview
```

Use the preview to test search. Pagefind indexes the final HTML during the
build. The output in `website/dist/` is a static site intended for the root
of a domain. Set `DOCS_SITE` to the public origin before building to generate
a sitemap. Local builds skip the sitemap when the variable is unset.

## Edit the docs

- Edit guides in `src/content/docs/` and sidebar groups in `astro.config.mjs`.
  Use Markdown for articles with HTML and MDX for React or Astro examples.
- The [package README](../README.md#components-and-styling) sets the
  component list and sidebar order. Edit each component's README to update
  the page itself. See [Avatar](../src/components/Avatar/README.md).
- Start with a one-sentence summary and `## Usage`. Show the smallest
  useful example using public imports. Include `## API Reference` on every
  component page with **Prop**, **Type**, **Default** and **Description**
  columns. Mark required inputs as **Required**. Put each compound part in
  its own table. `npm run check` verifies declared props and required flags.
- Add the working example in `src/examples/ComponentName.tsx` and register
  its variants in `src/components/ComponentDemo.tsx`. The **View code**
  panel displays the same file with the public stylesheet import.
- Edit [CHANGELOG.md](../CHANGELOG.md) for release notes.

The component MDX files, changelog page and `public/demos/` are generated
at startup and before builds. After changing their sources, restart the
dev server or run `npm run prepare:docs` in another terminal. Keep manual
edits outside these generated files.

## Interactive examples

The website builds the existing Vite playground and widget into isolated
directories. The HTML preview uses [the plain HTML example](../examples/plain-html/index.html)
with a local script URL and a stylesheet for the sample host page. Open
**Support** and press **Escape** to check focus recovery.

The static playground's HTTP tab explains how to start a local session.
Run `npm run demo` in the repository root and use its visitor URL to test
the [in-memory API](../examples/api/README.md).
