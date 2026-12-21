---
title: HTML quick start
description: Send your first support message from a plain HTML page and reply from a React inbox.
---

The widget runs on a plain page with one classic script. It includes the
launcher, conversation, composer, React runtime and styles.

## Try the panel

Open support below. Send a message, reply to the first message and press
**Escape** to minimize the panel. This sample uses an in-memory adapter.
Reloading clears the conversation. No messages leave this frame.

<iframe title="Local support chat" src="/demos/widget/" width="100%" height="608"></iframe>

## Exchange a photo with an agent

1. Run `npm ci` and `npm run demo` in a checkout of [develop](https://github.com/reglyph/chats/tree/develop).
2. Open the [HTML page](http://127.0.0.1:5189/plain-html/) and the [agent inbox](http://127.0.0.1:5189/?view=http&identity=agent) in separate windows.
3. Attach a sample photo, add a question and send. Minimize the widget.
4. In **Alex Morgan**, choose **Reply** on the photo and answer. Reopen the widget to see the quote. Reload to restore confirmed history.
5. Try the [custom adapter](http://127.0.0.1:5189/plain-html/manual.html). The same agent receives this visitor's messages in **Guest**. The uploader changes the filename.

Use synthetic data only. Restarting the local server clears its history and files.

## Add one tag

[Build the script](/html-widget/installation/#from-the-repository), serve
`dist/widget.js` at `/widget.js` and implement the
[standard routes](https://github.com/reglyph/chats/blob/develop/examples/api/README.md#standalone-widget)
under `/api/support` on your site.

```html
<script
  defer
  src="/widget.js"
  data-widget-id="store"
  data-api="/api/support"
></script>
```

The launcher appears on load. The first open requests a session and history.
See [configuration](/html-widget/configuration/) for styles and site policies
or [manual mounting](/html-widget/javascript-api/) to use another API.
