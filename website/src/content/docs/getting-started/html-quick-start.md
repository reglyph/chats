---
title: HTML quick start
description: Test the standalone support launcher with a classic script on a plain HTML page.
---

The standalone script lets you test a support panel on a page without React
or a bundler. This preview covers opening, closing and keyboard focus.
For sending messages, use the [React quick start](/getting-started/react-quick-start/).

## Try the panel

Select **Support** in the frame below. Focus moves to **Close**. Press
**Escape** while focus is inside the panel to return to the launcher.

<iframe title="HTML widget preview" src="/demos/widget/" width="100%" height="340"></iframe>

## Add one tag

[Build the script](/html-widget/installation/#from-the-repository) and serve
`dist/widget.js` at `/widget.js` on your site. Add this line to the
`<head>` of an existing HTML page.

```html
<script defer src="/widget.js" data-widget-id="store"></script>
```

Use a classic script. The loader reads its ID from `document.currentScript`,
which is unavailable to module scripts. The ID identifies the instance on
the page. It does not open a customer session.

To test a second instance, copy the tag and change the ID to `billing`.
You should see two launchers. Reusing `store` shows only one. See
[configuration](/html-widget/configuration/) for styling and troubleshooting.
