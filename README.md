[![Reglyph Chats — Composable chat UI for React](https://raw.githubusercontent.com/reglyph/chats/master/.github/assets/chats.png)](https://reglyph.dev/playground)

# Reglyph Chats

Build a React chat or a support inbox on your existing API. Reglyph handles
drafts, replies and scrolling. You own the data, delivery and authentication.
For a plain HTML page, [embed the support widget](#standalone-support-widget)
with one script tag.

[Documentation](https://docs.reglyph.dev/chats/) · [Playground](https://reglyph.dev/playground) · [npm](https://www.npmjs.com/package/@reglyph/chats) · [Changelog](https://docs.reglyph.dev/chats/changelog/) · [Storybook](https://docs.reglyph.dev/chats/storybook/)

## Quick start

Install the stable release in your app directory.

```sh
npm install @reglyph/chats
```

To try the latest beta from `develop`, use `npm install @reglyph/chats@beta`.

Use matching `react` and `react-dom` versions (`^18.3.1` or `^19.1.0`) and an
ESM bundler with CSS support. The package includes TypeScript declarations.
See the [Node.js requirements](https://docs.reglyph.dev/chats/getting-started/installation/#requirements).

### React

Save this as `LocalChat.tsx` and render `<LocalChat />` in a client component.
Open the app on localhost or over HTTPS so the browser can generate message
IDs. Type a message and press **Enter**. It appears in the list and the
draft clears. Use **Shift+Enter** for a new line.

```tsx title="LocalChat.tsx"
import { useState } from 'react';
import {
  ChatContainer,
  ChatInput,
  MessageList,
  type ChatMessage,
  type SendPayload,
} from '@reglyph/chats';
import '@reglyph/chats/styles.css';

export function LocalChat() {
  const { messages, sendMessage } = useLocalMessages();

  return (
    <ChatContainer aria-label="Notes" height={360}>
      <MessageList messages={messages} withReplies={false} />
      <ChatInput onSend={sendMessage} />
    </ChatContainer>
  );
}

function useLocalMessages() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  function sendMessage({ text }: SendPayload) {
    const message: ChatMessage = {
      id: crypto.randomUUID(),
      type: 'outgoing',
      text,
      createdAt: new Date().toISOString(),
    };

    setMessages((current) => [...current, message]);
  }

  return { messages, sendMessage };
}
```

`ChatInput` manages the draft. The `useLocalMessages` hook keeps sent
messages in memory until you reload the page.
[Try replies in the browser](https://docs.reglyph.dev/chats/getting-started/react-quick-start/#try-it-with-sample-messages).

### Connect an HTTP endpoint

Save this as `Chat.tsx` and render `<Chat />`. The `useChatMessages` hook
adds each [saved message](https://docs.reglyph.dev/chats/guides/connecting-your-api/#saved-messages)
to this tab's history. To use your own endpoint, change `saveMessage`.
You can also try the [local demo](#local-demo).

```tsx title="Chat.tsx"
import { useState } from 'react';
import {
  ChatContainer,
  ChatHeader,
  ChatInput,
  MessageList,
  type ChatMessage,
  type SendPayload,
} from '@reglyph/chats';
import '@reglyph/chats/styles.css';

export function Chat() {
  const { messages, sendMessage } = useChatMessages();

  return (
    <ChatContainer aria-label="Support" height={420}>
      <ChatHeader heading="Support" />
      <MessageList messages={messages} />
      <ChatInput defaultValue="Hello!" onSend={sendMessage} />
    </ChatContainer>
  );
}

function useChatMessages() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  async function sendMessage(draft: SendPayload) {
    const saved = await saveMessage(draft);
    setMessages((current) => [...current, saved]);
  }

  return { messages, sendMessage };
}

async function saveMessage(draft: SendPayload): Promise<ChatMessage> {
  const response = await fetch('/api/messages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(draft),
  });

  if (!response.ok) throw new Error('Could not send message');
  return response.json();
}
```

Press **Enter** to send or **Shift+Enter** for a new line. Select **Reply**
to send `{ text, replyToId }` instead of `{ text }`. The server assigns the ID
and timestamp and returns the quote. If your API only accepts text, set
`withReplies={false}` on `MessageList`.

`ChatInput` waits for `sendMessage` to finish before clearing the draft.
If `saveMessage` throws, the input keeps the draft and shows an error.
Return `false` from `onSend` to keep the draft and show your own error.

For live data, pass your query's rows to `MessageList`, oldest first. Keep
row IDs stable across retries and confirmations. Use ISO timestamps with
`Z` or a time zone offset for `createdAt`.

Pass the mutation's `mutateAsync` to `ChatInput` and update the query cache
from a receipt or a subscription. Use `value` with `onValueChange` to control
the draft yourself. Set `conversationId={activeId}` on `ChatContainer` when
switching threads.

Set `height` in pixels or CSS units to give the history a scroll area. For
thousands of rows, try [`<MessageList virtualize messages={messages} />`](https://docs.reglyph.dev/chats/components/message-list/#long-conversations).
Off-screen pages are absent from browser search and screen readers.

### Local demo

Use the Node.js version in `.nvmrc`. If you already have the repository,
start at `npm ci` in the project root.

```sh
git clone https://github.com/reglyph/chats.git
cd chats
npm ci
npm run demo
```

Open the [HTTP quick start](http://127.0.0.1:4192/quick) and the
[agent view](http://127.0.0.1:4192/?as=agent) in separate tabs. Send a message
and reply to it. The [two-way demo](http://127.0.0.1:4192/) uses
[TanStack Query and WebSocket](https://github.com/reglyph/chats/tree/master/examples/tanstack-ws).
Both use the same local in-memory server. Use sample data only. Restarting
clears the history. The [standalone widget](#standalone-support-widget)
uses a separate API.

### Standalone support widget

[Copy `widget.js` and `THIRD_PARTY_NOTICES.txt`](https://docs.reglyph.dev/chats/html-widget/installation/#copy-the-widget)
from `node_modules/@reglyph/chats/dist/` to your public directory.
Serve the host page over HTTPS (or localhost during development). The
widget needs `crypto.randomUUID()` to send. If you serve that directory
at the site root, add this script to your HTML.

```html
<script
  defer
  src="/widget.js"
  data-widget-id="store"
  data-api="/api/support"
></script>
```

The script includes React and its own styles. Set `data-api` to the base
URL of your [support API](https://docs.reglyph.dev/chats/html-widget/http-api/).
With the settings above, opening the panel sends `POST /api/support/session`
and then loads the conversation. Send a test message and verify the request
reaches your server. For other endpoints, use a
[custom adapter](https://docs.reglyph.dev/chats/html-widget/javascript-api/#connect-a-custom-api).
On sign-out, call `window.ReglyphChats?.get('store')?.destroy()`. Minimizing
the panel keeps the session and draft.

## Components and styling

See the [public exports and types](https://docs.reglyph.dev/chats/guides/api-reference/)
for data contracts, helpers and extension points.

Set `theme="dark"` and `accent="blue"` on `ChatContainer`, override
[CSS variables](https://docs.reglyph.dev/chats/customization/css-variables/) or
[use your own stylesheet](https://docs.reglyph.dev/chats/customization/unstyled-mode/).
For an existing shadcn/ui app, try the [support thread block](https://docs.reglyph.dev/chats/customization/shadcn/)
with your button styles and theme variables.

<details>
<summary>Component examples and props</summary>

| Component                                                                      | Purpose                                                |
| ------------------------------------------------------------------------------ | ------------------------------------------------------ |
| [ChatContainer](https://docs.reglyph.dev/chats/components/chat-container/)     | Layout, theme, locale and time zone                    |
| [ChatHeader](https://docs.reglyph.dev/chats/components/chat-header/)           | Title, avatar and actions                              |
| [MessageList](https://docs.reglyph.dev/chats/components/message-list/)         | History, replies, delivery and optional virtualization |
| [MessageGroup](https://docs.reglyph.dev/chats/components/message-group/)       | Adjacent messages from one sender                      |
| [Separator](https://docs.reglyph.dev/chats/components/separator/)              | Date or unread marker                                  |
| [ChatScrollbar](https://docs.reglyph.dev/chats/components/chat-scrollbar/)     | Scrollable viewport with an overlay scrollbar          |
| [Loader](https://docs.reglyph.dev/chats/components/loader/)                    | Loading indicator or skeleton                          |
| [TypingIndicator](https://docs.reglyph.dev/chats/components/typing-indicator/) | Typing announcement                                    |
| [Message](https://docs.reglyph.dev/chats/components/message/)                  | Sender, body, time and metadata                        |
| [ChatInput](https://docs.reglyph.dev/chats/components/chat-input/)             | Local or controlled drafts, replies and files          |
| [ChatSidebar](https://docs.reglyph.dev/chats/components/chat-sidebar/)         | Inbox navigation                                       |
| [DialogList](https://docs.reglyph.dev/chats/components/dialog-list/)           | Conversation selection and loading states              |
| [DialogCard](https://docs.reglyph.dev/chats/components/dialog-card/)           | Last message and unread count                          |
| [Search](https://docs.reglyph.dev/chats/components/search/)                    | Controlled search field                                |
| [Status](https://docs.reglyph.dev/chats/components/status/)                    | Presence indicator                                     |
| [AvatarGroup](https://docs.reglyph.dev/chats/components/avatar-group/)         | Avatars with an overflow count                         |
| [SupportWidget](https://docs.reglyph.dev/chats/components/support-widget/)     | React launcher and nonmodal panel                      |
| [Avatar](https://docs.reglyph.dev/chats/components/avatar/)                    | Profile photo or initials                              |
| [Image](https://docs.reglyph.dev/chats/components/image/)                      | Image sizing, loading and shape                        |

</details>

## Examples

- [Keep drafts when switching conversations](https://docs.reglyph.dev/chats/guides/in-app-chat/)
- [Exchange messages between a visitor and an agent](https://docs.reglyph.dev/chats/guides/connecting-your-api/#run-the-local-demo)
- [Upload files and retry failed uploads](https://docs.reglyph.dev/chats/guides/attachments/)
- [Add a support panel to a React app](https://docs.reglyph.dev/chats/guides/support-widget/)
- [Try the standalone widget in your browser](https://docs.reglyph.dev/chats/getting-started/html-quick-start/)

## Contributing

Browse the [examples](https://github.com/reglyph/chats/tree/master/examples)
or follow the [contributing guide](https://github.com/reglyph/chats/blob/master/CONTRIBUTING.md)
to run Storybook and the test suites locally.

## License

[MIT](https://github.com/reglyph/chats/blob/master/LICENSE) © [Reglyph](https://reglyph.dev/)

Distribute `dist/THIRD_PARTY_NOTICES.txt` alongside the standalone script.
It bundles React, React DOM and Scheduler (MIT) and `@bem-react/classname` (MPL-2.0).
