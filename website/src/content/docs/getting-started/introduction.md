---
title: Introduction
description: Choose a React chat, a plain HTML widget preview, or a local two-person demo.
---

`@reglyph/chats` provides the visual parts of a conversation. Your application
decides which messages to show, where to store drafts and what happens when
someone presses **Send**.

## Choose a starting point

| I want to…                                         | Start here                                               |
| -------------------------------------------------- | -------------------------------------------------------- |
| Try a chat in the browser and edit its JSX         | [Playground](/playground/)                               |
| Send a local message in my React app               | [React quick start](/getting-started/react-quick-start/) |
| Add a floating support button to a plain HTML page | [HTML quick start](/getting-started/html-quick-start/)   |
| Exchange messages between a visitor and an agent   | [Connecting your API](/guides/connecting-your-api/)      |

The HTML script currently opens and closes a preview panel. For a working
conversation, use the React components with local state or your own service.

## How a chat fits together

1. [ChatContainer](/components/chat-container/) sets the available space and
   theme. [ChatHeader](/components/chat-header/) identifies the conversation.
2. [MessageList](/components/message-list/) renders your rows in chronological
   order and keeps the reader's place when older messages arrive.
3. [ChatInput](/components/chat-input/) reports edits and sends the current
   draft to your callback. Accept the message into your queue before clearing
   the draft.
4. Update the outgoing row as your service confirms delivery. Keep its ID
   stable so a receipt updates the existing bubble.

You can start with the built-in [themes](/customization/themes/), replace a
[single part](/customization/custom-components/) such as the send button,
or bring [your own CSS](/customization/unstyled-mode/).
