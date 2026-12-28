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
Use the keyboard to activate it, then press **Tab** to focus search.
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

The demo supplies the selected theme and accent to both `ChatContainer`
elements in `Chats.jsx`. When composing your own inbox,
[pass those settings to each panel](/customization/themes/).

Edit `chats.json` to change the contacts or their histories. Each contact needs
a unique `id`, a `name` and a `messages` array. The file accepts 1–100
contacts and up to 65,536 UTF-16 code units. Use `photo` from 0 to 8 or omit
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
      {
        "id": "m1",
        "minutesAgo": 8,
        "type": "outgoing",
        "text": "Lunch at noon?"
      },
      { "id": "m2", "minutesAgo": 2, "type": "incoming", "text": "Same table?" }
    ]
  }
]
```

Keep a contact's ID to preserve its draft. Give each message a unique
string `id` within that chat and keep it when inserting or moving rows.
Leave `local-` for messages sent in the preview. For older JSON without IDs
the editor uses the time, direction, text and forwarded content to identify
each message. Identical messages need distinct IDs. If the JSON is
incomplete, the last valid preview stays visible. **Restore example** brings
back the original contacts and histories.

## Edit a conversation

- Open **Chat settings** beside the Playground heading to change the time
  zone, day separators and new message animation. Hover over a timestamp
  to read its full date and time.

- In **Chat.jsx**, change the heading or set `accent="violet"`.
  **Customize** controls the values that are still bound to variables.
- In **messages.json**, edit the [sample history](#sample-history) or replace it
  with your own synthetic messages.
- Open the **…** menu in the chat and reject the next send. The draft stays
  in place so you can retry it.
- Attach photos and documents together. Try a file drop or paste a screenshot.
  Set `withAttachments={false}` on `ChatInput` in **Chat.jsx** to turn off file selection.
- Hover over a long conversation to see the scrollbar. Set `withScrollbar={false}`
  on `ChatContainer` to hide the thumb and keep scrolling.

The editor accepts the example's components, props and literal values.
It keeps the last valid preview while you fix errors. **Restore example**
resets both files. Reload the page to clear your messages.

### Sample history

In **Support** and **Direct chat**, `messages.json` accepts an array with
up to 100 messages and 65,536 UTF-16 code units. Use a unique nonempty
string `id` without the `local-` prefix, `type` (`incoming`, `outgoing` or
`system`), `text` and an ISO `createdAt` with a time zone. The only optional
field is `author` with string `id` and `name`.

```json
[
  {
    "id": "shipment",
    "type": "incoming",
    "text": "Your order is on its way.",
    "createdAt": "2026-03-15T12:15:00Z",
    "author": { "id": "a1", "name": "Ari" }
  }
]
```

Unsupported fields such as `delivery`, `unavailable` and `replyTo` produce
an error and leave the last valid preview intact. Try replies and files
using the live controls. For all [ChatMessage fields](/guides/connecting-your-api/#saved-messages),
use the [React quick start](/getting-started/react-quick-start/).

## Exchange messages over HTTP

The **HTTP** tab links to the [local setup](/guides/connecting-your-api/#run-the-local-demo).
Send a message from the README component and watch it arrive in the agent
view over WebSocket. Use **Both views** for a two-way conversation.

To try the HTML widget without a backend, open the
[in-memory support example](/getting-started/html-quick-start/#try-the-panel).
