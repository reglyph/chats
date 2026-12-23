[![Reglyph Chats — Composable chat UI for React](https://raw.githubusercontent.com/reglyph/chats/master/.github/assets/chats.png)](https://reglyph.dev/playground)

# Reglyph Chats

Build a conversation view, a searchable inbox or a support panel with React.
For a plain HTML page, [embed the support widget](#standalone-support-widget)
with one script tag.

[Documentation](https://docs.reglyph.dev/chats/) · [Playground](https://reglyph.dev/playground) · [npm](https://www.npmjs.com/package/@reglyph/chats) · [Changelog](https://github.com/reglyph/chats/blob/master/CHANGELOG.md)

## Quick start

```sh
npm install @reglyph/chats
```

Use matching `react` and `react-dom` versions (`^18.3.1` or `^19.1.0`) and an
ESM bundler with CSS support. The package includes TypeScript declarations.
See the [Node.js requirements](https://docs.reglyph.dev/chats/getting-started/installation/).

**Upgrading from 0.2.0?** Import `@reglyph/chats/styles.css` once in your app
entry point. Existing `Message.Sender` and `Message.Body` markup still works.
See the [migration guide](https://docs.reglyph.dev/chats/migration/).

### React

Save this as `Chat.tsx` and render `<Chat />` on localhost or HTTPS. Press
**Enter** to send the draft or **Shift+Enter** for a new line. This example
stores messages in React state, so reloading clears the conversation.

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

Give the container a height so the list can scroll. The React components
leave authentication, delivery and storage to your app. When you
[connect your API](https://docs.reglyph.dev/chats/guides/connecting-your-api/),
keep the row ID stable across retries and confirmations. Clear the controlled
draft only when your app accepts the message.

### Standalone support widget

[Copy the script and notices](https://docs.reglyph.dev/chats/html-widget/installation/#copy-the-widget)
from the installed package's `dist/` directory to your static assets.
Serve `widget.js` at the URL below and point `data-api` at your
[support API](https://github.com/reglyph/chats/blob/master/website/src/content/docs/html-widget/http-api.md).

```html
<script
  defer
  src="/widget.js"
  data-widget-id="store"
  data-api="/api/support"
></script>
```

The script includes React and its own styles. Opening the panel starts a
session and loads the conversation. To use different endpoints, mount the
widget with a [custom adapter](https://docs.reglyph.dev/chats/html-widget/javascript-api/#connect-a-custom-api).
On sign-out, call `window.ReglyphChats?.get('store')?.destroy()`. Minimizing
the panel keeps the session and draft.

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
