[![Reglyph Chats — Composable chat UI for React](https://raw.githubusercontent.com/reglyph/chats/master/.github/assets/chats.png)](https://reglyph.dev/playground)

# Reglyph Chats

Build a React chat, a searchable inbox or a standalone HTML support widget.
Your app handles authentication, message delivery and storage.

[Documentation](https://docs.reglyph.dev/chats/) · [Playground](https://reglyph.dev/playground) · [npm](https://www.npmjs.com/package/@reglyph/chats) · [Changelog](https://docs.reglyph.dev/chats/changelog/)

## Quick start

```sh
npm install @reglyph/chats
```

Use matching `react` and `react-dom` versions (`^18.3.1` or `^19.1.0`) and a
bundler that supports ESM and CSS imports. TypeScript declarations are included.
See [Node.js requirements](https://docs.reglyph.dev/chats/getting-started/installation/) or [upgrade from 0.2.0](https://docs.reglyph.dev/chats/migration/).

Save this as `Chat.tsx` and render `<Chat />` on the client. Press **Enter**
to send the first message. Reloading clears the local history.

```tsx
import { useState } from 'react';
import {
  ChatContainer,
  ChatHeader,
  ChatInput,
  MessageList,
  type ChatMessage,
} from '@reglyph/chats';
import '@reglyph/chats/styles.css';

export function Chat() {
  const [draft, setDraft] = useState('Hello!');
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  return (
    <ChatContainer aria-label="Support" style={{ height: 420 }}>
      <ChatHeader heading="Support" />
      <MessageList messages={messages} />
      <ChatInput
        value={draft}
        onValueChange={setDraft}
        onSend={({ text }) => {
          const id = crypto.randomUUID();
          const createdAt = new Date().toISOString();
          setMessages((rows) => [
            ...rows,
            { id, type: 'outgoing', text, createdAt },
          ]);
          setDraft('');
        }}
      />
    </ChatContainer>
  );
}
```

Give the container a height so the list can scroll. Import the stylesheet
once for the built-in themes. When you [connect your API](https://docs.reglyph.dev/chats/guides/connecting-your-api/),
keep each message ID stable and clear the draft once your app accepts it.

## Components and styling

Set `theme="dark"` and `accent="mint"` on `ChatContainer`, override
[CSS variables](https://docs.reglyph.dev/chats/customization/css-variables/) or
[use your own stylesheet](https://docs.reglyph.dev/chats/customization/unstyled-mode/).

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
- <a name="exchange-messages-over-http"></a>[Exchange messages between a visitor and an agent](https://docs.reglyph.dev/chats/guides/connecting-your-api/#run-the-local-demo)
- <a name="reply-and-send-a-file"></a>[Upload files and retry failed uploads](https://docs.reglyph.dev/chats/guides/attachments/)
- [Add a support panel to a React app](https://docs.reglyph.dev/chats/guides/support-widget/)
- <a name="standalone-support-widget"></a>[Serve the standalone widget on a plain HTML page](https://docs.reglyph.dev/chats/getting-started/html-quick-start/)

## Contributing

<a name="run-the-playground-inside-the-reglyph-landing-page"></a>See the [repository examples](https://github.com/reglyph/chats/tree/master/examples) and [contributing guide](https://github.com/reglyph/chats/blob/master/CONTRIBUTING.md).

## License

[MIT](https://github.com/reglyph/chats/blob/master/LICENSE) © [Reglyph](https://reglyph.dev/)

Distribute `dist/THIRD_PARTY_NOTICES.txt` alongside the standalone script.
It bundles React, React DOM and Scheduler (MIT) and `@bem-react/classname` (MPL-2.0).
