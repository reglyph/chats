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
  // Capture the nonce while this classic script is running.
  const widgetNonce = document.currentScript?.nonce;
  const help = document.getElementById('help');
  const feedback = document.getElementById('help-status');
  help.addEventListener('click', () => {
    const current = window.ReglyphChats?.get('store');
    if (current) return current.open();

    help.disabled = true;
    feedback.textContent = 'Loading support…';
    const script = document.createElement('script');
    if (widgetNonce) script.nonce = widgetNonce;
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

Check the instance in the `load` handler. Session and message requests start
on open and can fail independently.

With a [nonce-based Content Security Policy](/html-widget/configuration/#site-and-api-policies),
give the script above the nonce for this response. Read it before the click
because `document.currentScript` is only set while a classic script runs.
In an ES module, pass the nonce from the host page instead. Set `script.nonce`
before appending the widget, even with `'strict-dynamic'`. The widget also
uses it for its shadow stylesheet.

## Check keyboard behavior

1. In the [standalone example](/demos/widget/), press **Tab** to focus **Open support**.
2. Press **Enter** or **Space**. The launcher reports `aria-expanded="true"` and focus moves to the panel.
3. Focus the message field and press **Alt+↑** to enter the history. Press **Escape** to return to the field.
4. Press **Escape** again to minimize the panel and return focus to **Open support**.
5. Open it again and activate **Close support**. The launcher reports `aria-expanded="false"`.

After a keyboard retry of the initial load or a send, focus moves to the
panel so **Escape** still closes the widget. If the session expires while
you type or navigate the history, focus stays in the panel. A field on
the host page keeps its focus during expiry.

Calling `open()` from elsewhere on the page moves focus back to the panel.
Calling it while typing leaves the caret in place.

For application-level callbacks, use the React components. [ChatInput](/components/chat-input/) reports draft changes and send requests, while [MessageList](/components/message-list/) reports scroll position and retry requests.
