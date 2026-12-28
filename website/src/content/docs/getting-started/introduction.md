---
title: Introduction
description: Choose React components or a standalone HTML support widget for your application.
---

`@reglyph/chats` provides the UI for conversations, inboxes and support panels.
Your application supplies the messages, handles sends and stores the history.

| Goal                                            | Start here                                               |
| ----------------------------------------------- | -------------------------------------------------------- |
| Install the npm package and check compatibility | [Installation](/getting-started/installation/)           |
| Send a message in React                         | [React quick start](/getting-started/react-quick-start/) |
| Embed support on a plain HTML page              | [HTML quick start](/getting-started/html-quick-start/)   |
| Look up a prop, callback or message type        | [Exports and types](/guides/api-reference/)              |
| Connect a backend                               | [API integration](/guides/connecting-your-api/)          |
| Edit a working chat in the browser              | [Playground](/playground/)                               |

## React data flow

1. Set the height and [theme](/customization/themes/) on [ChatContainer](/components/chat-container/).
2. Pass messages to [MessageList](/components/message-list/) in chronological order.
3. Pass your send handler to [ChatInput](/components/chat-input/). It keeps the draft until you accept the send. Include `value` and `onValueChange` to take control.
4. Apply the server's saved message to your message list. Keep row IDs stable across refreshes.

Try the [local example](/guides/connecting-your-api/#run-the-local-demo) to see
a customer and an agent exchange replies on the same server.
