---
title: HTML quick start
description: Embed a support chat with one script tag and connect it to your API.
---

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

Open support below, send a message and press **Escape** to minimize the panel.
The example runs entirely in your browser. Reloading clears the conversation.

<iframe title="Local support chat" src="/demos/widget/" width="100%" height="608"></iframe>

## Exchange a photo with an agent

Start the [local HTTP demo](/guides/connecting-your-api/#run-the-local-demo).
Open the [HTML page](http://127.0.0.1:5189/plain-html/) and the
[agent inbox](http://127.0.0.1:5189/?view=http&identity=agent) in separate windows.
Send a sample photo, then reply in **Alex Morgan**. The
[custom adapter example](http://127.0.0.1:5189/plain-html/manual.html) uses **Guest**.
