---
title: Playground
description: Edit a React conversation, change the theme and simulate rejected messages.
tableOfContents: false
---

Try **Support** or **Direct chat**. Type a message and press **Enter** to
send it locally. Switch to **Compare** to view both drafts together.
Choose **Chats** for a searchable inbox. Open a conversation, pin or mute
it in the **…** menu and switch between contacts to try separate drafts.
Selecting a conversation puts the caret in the message field. Turn off
**Focus input on open** in **Customize** to disable this. On a narrow
screen, **Back to chats** returns to the list without focusing search.
<a href="/demos/playground/" target="_blank" rel="noopener">Open the full editor in a new tab ↗</a>

<iframe title="Reglyph Chats live editor" src="/demos/playground/" width="100%" height="840"></iframe>

## Compare long histories

Open [Performance](/demos/playground/?view=performance) to try a local chat
with up to 3,000 generated messages. Pick a preset or enter a count and
press **Generate**. Switch **Virtualization** as you scroll to see how many
messages are mounted. **Measure both modes** times one list mount and layout
in each mode at the same reading position. Switching tabs frees the hidden
rows and restores your reading position on return. Your own messages and
draft stay in the preview when you change the sample size.

## Customize the inbox

Open [Chats](/demos/playground/?view=chats) and use **Customize** to change the
theme, accent color and bubble radius across the inbox. Toggle avatars, previews,
timestamps, receipts, the typing indicator, the scrollbar or attachments.
Turning off **Attachments** clears unsent files in this inbox. Try
**Disable input** to see how an unavailable composer looks. **Reset** restores
these settings without changing the conversation.

Edit `chats.json` to change the contacts or their histories. Each contact needs
a unique `id`, a `name` and a `messages` array. Use `photo` from 0 to 8 or omit
it for initials. The list preview comes from the newest message. A smaller
`minutesAgo` places a message closer to the time you opened the example.

```json
[
  {
    "id": "lee",
    "name": "Lee Tan",
    "online": true,
    "pinned": true,
    "messages": [
      { "minutesAgo": 8, "type": "outgoing", "text": "Lunch at noon?" },
      { "minutesAgo": 2, "type": "incoming", "text": "Same table?" }
    ]
  }
]
```

Keep a contact's ID to preserve its draft while editing. If the JSON is
incomplete, the last valid preview stays visible. **Restore example** brings
back the original contacts and histories.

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

The **HTTP** tab links to the [local setup](/guides/connecting-your-api/#run-the-local-demo).
Send a message from the README component and watch it arrive in the agent
view over WebSocket. Use **Both views** for a two-way conversation.

To try the HTML widget without a backend, open the
[in-memory support example](/getting-started/html-quick-start/#try-the-panel).
