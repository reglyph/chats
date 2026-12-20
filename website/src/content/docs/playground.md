---
title: Playground
description: Edit a React conversation, change the theme and simulate rejected messages.
tableOfContents: false
---

Try **Support** or **Direct chat**. Type a message and press **Enter** to
send it locally. Switch to **Compare** to view both drafts together.
<a href="/demos/playground/" target="_blank" rel="noopener">Open the full editor in a new tab ↗</a>

<iframe title="Reglyph Chats live editor" src="/demos/playground/" width="100%" height="840"></iframe>

## Edit a conversation

- In **Chat.jsx**, change the heading or set the accent to `'#7baaff'`.
  **Customize** controls the values that are still bound to variables.
- In **messages.json**, add a row with a unique ID, a type, text and an ISO
  timestamp with a time zone. Leave the `local-` prefix for the preview.
- Open the **…** menu in the chat and reject the next send. The draft stays
  in place so you can retry it.

The editor accepts the example's components, props and literal values.
It keeps the last valid preview while you fix errors. **Restore example**
resets both files. Reload the page to clear your messages.

## Exchange messages over HTTP

The **HTTP** tab needs the local demo server. To try it, run the following
command from the repository root and use the visitor URL it prints.

```sh
npm run demo
```

[Connect a visitor and an agent](/guides/connecting-your-api/) to test
pagination, delivery status and recovery after a failed send.
