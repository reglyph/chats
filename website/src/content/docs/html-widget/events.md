---
title: Events
description: Handle script loading and check the keyboard and focus behavior of the HTML widget.
---

The widget supports browser script events and keyboard interaction. It does not publish widget events for opening, closing, messages or delivery.

## Detect script loading

If your app loads the widget on demand, attach listeners before inserting the script. A successful download can still leave the ID unregistered, so check for the [instance handle](/html-widget/javascript-api/) in the load handler.

```js title="Run after the page body is available"
const script = document.createElement('script');
script.src = '/widget.js';
script.dataset.widgetId = 'store';
script.dataset.api = '/api/support';

script.addEventListener('load', () => {
  const panel = window.ReglyphChats?.get('store');
  if (panel) {
    panel.open();
  } else {
    console.warn('Check the widget ID and the existing registry.');
  }
});

script.addEventListener('error', () => {
  console.warn('Could not load the support widget.');
});

document.head.append(script);
```

Use this in place of the static tag from [Installation](/html-widget/installation/). The `load` event belongs to the script and fires independently of the visitor opening or closing the panel.

## Check keyboard behavior

1. In the [standalone example](/demos/widget/), press **Tab** to focus **Open support**.
2. Press **Enter** or **Space**. The launcher reports `aria-expanded="true"` and focus moves to the panel.
3. Press **Escape** while focus is inside the widget. The panel closes and focus returns to **Open support**.
4. Open it again and activate **Close support**. The launcher reports `aria-expanded="false"`.

After a keyboard retry of the initial load or a send, focus moves to the
panel so **Escape** still closes the widget. Calling `open()` from elsewhere on the page moves
focus back to the panel. Calling it while typing leaves the caret in place.

For application-level callbacks, use the React components. [ChatInput](/components/chat-input/) reports draft changes and send requests, while [MessageList](/components/message-list/) reports scroll position and retry requests.
