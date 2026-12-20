---
title: Playground
description: Edit a React conversation, change the theme and simulate rejected messages.
tableOfContents: false
---

Try **Support** or **Direct chat**. Type a message and press **Enter** to
send it locally. Switch to **Compare** to view both drafts together.
Choose **Chats** for a searchable inbox. Open a conversation, pin or mute
it in the **…** menu and switch between contacts to try separate drafts.
On a narrow screen, **Back to chats** returns to the list.
<a href="/demos/playground/" target="_blank" rel="noopener">Open the full editor in a new tab ↗</a>

<iframe title="Reglyph Chats live editor" src="/demos/playground/" width="100%" height="840"></iframe>

## Edit a conversation

- Open **Chat settings** beside the Playground heading to change the time
  zone, day separators and new message animation. Hover over a timestamp
  to read its full date and time.

- In **Chat.jsx**, change the heading or set `accent="violet"`.
  **Customize** controls the values that are still bound to variables.
- In **messages.json**, add a row with a unique ID, a type, text and an ISO
  timestamp with a time zone. Leave the `local-` prefix for the preview.
- Open the **…** menu in the chat and reject the next send. The draft stays
  in place so you can retry it.
- Attach photos and documents together. Try a file drop or paste a screenshot.
  Set `withAttachments={false}` on `ChatInput` in **Chat.jsx** to turn off file selection.
- Hover over a long conversation to see the scrollbar. Set `withScrollbar={false}`
  on `ChatContainer` to hide the thumb and keep scrolling.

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
