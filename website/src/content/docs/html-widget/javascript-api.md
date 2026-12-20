---
title: JavaScript API
description: Open, close and remove a preview panel through window.ReglyphChats.
---

The [classic script](/html-widget/installation/) registers each panel in `window.ReglyphChats`. Look it up by the same ID you supplied in `data-widget-id`. This interface belongs to the standalone prototype and may change.

## Open from your own button

Load your controls after the widget. With both scripts deferred, the browser runs them in document order after parsing the page.

```html title="index.html"
<script defer src="/widget.js" data-widget-id="store"></script>
<script defer src="/help.js"></script>

<button id="order-help" type="button">Help with this order</button>
```

```js title="help.js"
const help = document.getElementById('order-help');
const panel = window.ReglyphChats?.get('store');

if (panel) {
  help.addEventListener('click', () => panel.open());
} else {
  help.hidden = true;
}
```

Opening moves focus to **Close**. When the panel closes, focus returns to its built-in **Support** launcher, even if a different button opened it.

## Instance methods

| Call                          | Effect                                                                   |
| ----------------------------- | ------------------------------------------------------------------------ |
| `window.ReglyphChats.get(id)` | Returns the handle for a registered ID, or `undefined` if it is missing. |
| `panel.open()`                | Shows this panel.                                                        |
| `panel.close()`               | Hides this panel and keeps its launcher available.                       |
| `panel.destroy()`             | Unmounts the panel, removes its launcher and releases the ID.            |

## Remove a panel

When leaving a route that owns a widget, remove its instance. Other IDs stay registered.

```js
window.ReglyphChats?.get('store')?.destroy();
```

Calling `destroy()` twice is harmless. The old handle no longer opens a panel. To reuse the ID, load a new script tag with that ID and look up the new handle. The prototype exposes no separate mount method.
