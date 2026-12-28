---
title: HTML quick start
description: Embed a support chat with one script tag and connect it to your API.
---

Serve the page over **HTTPS** or use localhost for development. Sending
requires `crypto.randomUUID()` on the host page, even with a custom adapter.

## Add one tag

```sh
npm install @reglyph/chats
```

[Copy the widget and notices](/html-widget/installation/#copy-the-widget) to
your static assets. Serve the script at `/widget.js` and implement the
[HTTP routes](/html-widget/http-api/) under `/api/support`. The package
provides the browser script. Your service handles authentication and stores
the messages.

```html
<script
  defer
  src="/widget.js"
  data-widget-id="store"
  data-api="/api/support"
></script>
```

The script includes React and styles. On first open, it requests a session
and loads the conversation. For another API format, [mount with a custom adapter](/html-widget/javascript-api/#connect-a-custom-api).

## Try the panel

Open support below, send a message and press **Escape** in the message field to minimize the panel.
The example runs entirely in your browser. Reloading clears the conversation.

<iframe title="Local support chat" src="/demos/widget/" width="100%" height="608"></iframe>

## Connect your server

Use the [HTTP contract](/html-widget/http-api/) to load a session and history,
then [verify your first send](/html-widget/installation/#verify-the-result).
If your endpoints differ, start with
the [working in-memory adapter](https://github.com/reglyph/chats/blob/master/website/public/widget-demo.js)
and replace its methods with your own requests. See [custom adapters](/html-widget/javascript-api/#connect-a-custom-api)
for the type definitions and lifecycle.
