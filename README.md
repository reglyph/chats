[![Reglyph Chats — Composable chat UI for React](https://raw.githubusercontent.com/reglyph/chats/master/.github/assets/chats.png)](https://reglyph.dev/playground)

# Reglyph Chats

Build a conversation view, a searchable inbox or a support panel with React.
Your app supplies the messages and handles delivery.
For a plain HTML page, [embed the support widget](#standalone-support-widget)
with one script tag.

[Documentation](https://docs.reglyph.dev/chats/) · [Playground](https://reglyph.dev/playground) · [npm](https://www.npmjs.com/package/@reglyph/chats) · [Changelog](https://docs.reglyph.dev/chats/changelog/) · [Storybook](https://docs.reglyph.dev/chats/storybook/)

## Quick start

Install the stable release from npm.

```sh
npm install @reglyph/chats
```

To try the latest beta from `develop`, use `npm install @reglyph/chats@beta`.

React apps need matching `react` and `react-dom` versions (`^18.3.1` or
`^19.1.0`) and an ESM bundler with CSS support. The package includes
TypeScript declarations. See the [Node.js requirements](https://docs.reglyph.dev/chats/getting-started/installation/#requirements).

### React

Save this as `Chat.tsx` and render `<Chat />` in a client component.
Press **Enter** to send “Order #42” or **Shift+Enter** for a new line.
The example runs without a backend. Reloading resets the conversation.

```tsx
import { useRef, useState } from 'react';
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
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      type: 'incoming',
      text: 'Which order can I help with?',
      createdAt: '2026-01-03T08:25:00Z',
    },
  ]);
  const [draft, setDraft] = useState('Order #42');
  const nextId = useRef(2);

  function sendMessage({ text }: SendPayload) {
    const message: ChatMessage = {
      id: String(nextId.current++),
      type: 'outgoing',
      text,
      createdAt: new Date().toISOString(),
    };
    setMessages((current) => [...current, message]);
    setDraft('');
  }

  return (
    <ChatContainer aria-label="Support" style={{ height: 420 }}>
      <ChatHeader heading="Support" />
      <MessageList messages={messages} />
      <ChatInput
        autoFocus
        value={draft}
        onValueChange={setDraft}
        onSend={sendMessage}
      />
    </ChatContainer>
  );
}
```

Import the stylesheet once for the built-in themes. Set the height on
`ChatContainer` so the history can scroll between the header and input.

#### Connect your API

[Map your data to `ChatMessage`](https://docs.reglyph.dev/chats/guides/connecting-your-api/)
and pass `MessageList` a new array, oldest first. Replace the demo counter
with IDs that stay stable across retries and confirmations. Use ISO timestamps
with `Z` or a time zone offset for `createdAt`.

`ChatInput` reads the draft from `value` and reports edits through
`onValueChange`. The `onSend` handler receives a `SendPayload` and can
return a promise. Call `setDraft('')` only after your app accepts the message.
If the server rejects it, return `false` without clearing the text to keep
the draft and selected files.

### Standalone support widget

[Copy `widget.js` and `THIRD_PARTY_NOTICES.txt`](https://docs.reglyph.dev/chats/html-widget/installation/#copy-the-widget)
from `node_modules/@reglyph/chats/dist/` to your public directory.
If you serve that directory at the site root, add this script to your HTML.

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
and then loads the conversation. For other endpoints, use a
[custom adapter](https://docs.reglyph.dev/chats/html-widget/javascript-api/#connect-a-custom-api).
On sign-out, call `window.ReglyphChats?.get('store')?.destroy()`. Minimizing
the panel keeps the session and draft.

## Components and styling

Set `theme="dark"` and `accent="blue"` on `ChatContainer`, override
[CSS variables](https://docs.reglyph.dev/chats/customization/css-variables/) or
[use your own stylesheet](https://docs.reglyph.dev/chats/customization/unstyled-mode/).
Use [`ChatProvider`](https://docs.reglyph.dev/chats/components/chat-container/#time-zone-and-message-display)
to share locale, time zone and animation settings across conversations.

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
| [ChatInput](https://docs.reglyph.dev/chats/components/chat-input/)             | Controlled draft, files and send actions               |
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
- [Render long conversations with virtualization](https://docs.reglyph.dev/chats/components/message-list/#long-conversations)
- [Exchange messages between a visitor and an agent](https://docs.reglyph.dev/chats/guides/connecting-your-api/#run-the-local-demo)
- [Upload files and retry failed uploads](https://docs.reglyph.dev/chats/guides/attachments/)
- [Add a support panel to a React app](https://docs.reglyph.dev/chats/guides/support-widget/)
- [Try the standalone widget in your browser](https://docs.reglyph.dev/chats/getting-started/html-quick-start/)

## Contributing

Browse the [examples](https://github.com/reglyph/chats/tree/develop/examples)
or follow the [contributing guide](https://github.com/reglyph/chats/blob/develop/CONTRIBUTING.md)
to run Storybook and the test suites locally.

## License

[MIT](https://github.com/reglyph/chats/blob/master/LICENSE) © [Reglyph](https://reglyph.dev/)

Distribute `dist/THIRD_PARTY_NOTICES.txt` alongside the standalone script.
It bundles React, React DOM and Scheduler (MIT) and `@bem-react/classname` (MPL-2.0).
