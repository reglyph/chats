---
title: Events
description: Handle script loading and check the keyboard and focus behavior of the HTML widget.
---

The widget supports browser script events and keyboard interaction. It does not publish widget events for opening, closing, messages or delivery.

## Detect script loading

If the site already has a support button, defer the script download until
the visitor presses it. Use this example in place of the static tag in
[Installation](/html-widget/installation/). The disabled button prevents
duplicate downloads. The next click reuses the [instance](/html-widget/javascript-api/).

```html title="On-demand support"
<button type="button" id="help">Ask about my order</button>
<p role="status" id="help-status"></p>
<script>
  const help = document.getElementById('help');
  const feedback = document.getElementById('help-status');
  help.addEventListener('click', () => {
    const current = window.ReglyphChats?.get('store');
    if (current) return current.open();

    help.disabled = true;
    feedback.textContent = 'Loading support…';
    const script = document.createElement('script');
    script.src = '/widget.js';
    script.dataset.widgetId = 'store';
    script.dataset.api = '/api/support';

    function failed() {
      script.remove();
      help.disabled = false;
      feedback.textContent = 'Could not load support. Try again.';
    }
    script.addEventListener('error', failed);
    script.addEventListener('load', () => {
      const panel = window.ReglyphChats?.get('store');
      if (!panel) return failed();
      feedback.textContent = '';
      help.disabled = false;
      panel.open();
    });
    document.head.append(script);
  });
</script>
```

The `load` event means the script ran. Session and message requests start
on open and can fail independently. For a strict Content Security Policy,
put the click handler in your existing approved JavaScript bundle.

## Check keyboard behavior

1. In the [standalone example](/demos/widget/), press **Tab** to focus **Open support**.
2. Press **Enter** or **Space**. The launcher reports `aria-expanded="true"` and focus moves to the panel.
3. Press **Escape** while focus is inside the widget. The panel closes and focus returns to **Open support**.
4. Open it again and activate **Close support**. The launcher reports `aria-expanded="false"`.

After a keyboard retry of the initial load or a send, focus moves to the
panel so **Escape** still closes the widget. If the session expires while
you type or navigate the history, focus stays in the panel. A field on
the host page keeps its focus during expiry.

Calling `open()` from elsewhere on the page moves focus back to the panel.
Calling it while typing leaves the caret in place.

For application-level callbacks, use the React components. [ChatInput](/components/chat-input/) reports draft changes and send requests, while [MessageList](/components/message-list/) reports scroll position and retry requests.
