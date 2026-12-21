[![Reglyph Chats — Composable chat UI for React](.github/assets/chats.png)](https://reglyph.dev/playground)

# Reglyph Chats

**A ready-to-use chat library for React.**

Add direct messages, a searchable inbox, or a support widget to your app.
`@reglyph/chats` includes replies, file attachments, and read receipts.
Your API handles message delivery and storage.

[**Try the playground**](https://reglyph.dev/playground) · [Quick start](#quick-start) · [Documentation](https://docs.reglyph.dev/chats/) · [Examples](#examples) · [Changelog](CHANGELOG.md)

## Quick start

This guide covers 0.19.x. Check [npm](https://www.npmjs.com/package/@reglyph/chats)
before installing. If you have 0.2.0, follow the
[migration guide](https://docs.reglyph.dev/chats/migration/).

```sh
npm install @reglyph/chats@^0.19.0
```

Before publication, use the [local archive](https://docs.reglyph.dev/chats/getting-started/installation/#build-the-package).
Run `npm ci`, `npm run build` and `npm run pack:release` in the repository.
Copy the tarball from `npm-package/` to your app and run
`npm install ./reglyph-chats-0.19.0.tgz` there.

| Target     | Supported setup                                                                                                  |
| ---------- | ---------------------------------------------------------------------------------------------------------------- |
| React app  | Matching React and React DOM `^18.3.1` or `^19.1.0`. The two consumer tests start at 18.3.1 and 19.1.0.          |
| Bundler    | ESM with CSS imports. Import `@reglyph/chats/styles.css` once for the built-in themes.                           |
| Plain HTML | Serve `widget.js` from the package and supply a compatible API or an adapter. No React installation on the page. |
| Node.js    | `^20.19.0`, `^22.13.0` or `>=24.0.0`. The library checkout uses 22.17.0.                                         |

Save the example as `Chat.tsx` and render `<Chat />` in your React app.
Press **Enter** to send the reply from the banner, then type your own.

<details>
<summary>Chat.tsx — Send and display messages</summary>

This example keeps messages in memory until you reload the page.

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
  const [draft, setDraft] = useState('You’re in it :)');
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome',
      type: 'incoming',
      text: 'Can I try the new chat?',
      createdAt: new Date().toISOString(),
    },
  ]);

  return (
    <ChatContainer
      theme="dark"
      style={{
        'height': 420,
        '--rg-accent': '#ff3f42',
        '--rg-on-accent': '#100708',
      }}
    >
      <ChatHeader heading="Alex Morgan" />
      <MessageList messages={messages} />
      <ChatInput
        value={draft}
        onValueChange={setDraft}
        onSend={({ text }) => {
          const createdAt = new Date().toISOString();
          setMessages((rows) => [
            ...rows,
            { id: String(rows.length), type: 'outgoing', text, createdAt },
          ]);
          setDraft('');
        }}
      />
    </ChatContainer>
  );
}
```

</details>

To exchange messages between users, [connect your API](https://docs.reglyph.dev/chats/guides/connecting-your-api/).
For a plain HTML page, use the [standalone support widget](https://docs.reglyph.dev/chats/getting-started/html-quick-start/).

## Components and styling

Choose a [theme and accent color](https://docs.reglyph.dev/chats/customization/themes/)
for each chat or [bring your own CSS](examples/playground/unstyled.tsx).

<details>
<summary>Component reference</summary>

| Component                                                   | Purpose                                                             |
| ----------------------------------------------------------- | ------------------------------------------------------------------- |
| [ChatContainer](src/components/ChatContainer/README.md)     | Set a height, a light or dark theme and per-instance CSS variables. |
| [ChatHeader](src/components/ChatHeader/README.md)           | Supply a heading, avatar, subtitle and actions.                     |
| [MessageList](src/components/MessageList/README.md)         | Render a named log with custom content, metadata or entire rows.    |
| [MessageGroup](src/components/MessageGroup/README.md)       | Share one avatar across adjacent messages.                          |
| [Separator](src/components/Separator/README.md)             | Label a day boundary or unread marker.                              |
| [ChatScrollbar](src/components/ChatScrollbar/README.md)     | Style a native keyboard-scrollable viewport.                        |
| [Loader](src/components/Loader/README.md)                   | Provide a loading label, skeleton or custom placeholder.            |
| [TypingIndicator](src/components/TypingIndicator/README.md) | Announce host-supplied typing text in a reserved line.              |
| [Message](src/components/Message/README.md)                 | Compose sender, body, time and other metadata.                      |
| [ChatInput](src/components/ChatInput/README.md)             | Control a multiline editor, errors and send button.                 |
| [ChatSidebar](src/components/ChatSidebar/README.md)         | Compose inbox navigation and search.                                |
| [DialogList](src/components/DialogList/README.md)           | Select a conversation and handle loading, errors and empty results. |
| [DialogCard](src/components/DialogCard/README.md)           | Show a preview, last update and unread badge.                       |
| [Search](src/components/Search/README.md)                   | Edit and clear a controlled search query.                           |
| [Status](src/components/Status/README.md)                   | Pair a presence indicator with an accessible label.                 |
| [AvatarGroup](src/components/AvatarGroup/README.md)         | Show team members with an overflow count.                           |
| [SupportWidget](src/components/SupportWidget/README.md)     | Control a launcher and nonmodal panel.                              |
| [Avatar](src/components/Avatar/README.md)                   | Show an image, initials or a fallback.                              |
| [Image](src/components/Image/README.md)                     | Control dimensions, loading priority and corner shape.              |

</details>

## Examples

- [Build a searchable inbox and a React support widget](examples/README.md#compose-an-inbox-and-a-react-support-widget)
- <a name="exchange-messages-over-http"></a>[Exchange messages between a visitor and an agent](examples/README.md#exchange-messages-over-http)
- <a name="reply-and-send-a-file"></a>[Reply with a quote and retry a failed upload](examples/README.md#reply-and-send-a-file)
- <a name="standalone-support-widget"></a>[Try the HTML widget with the React inbox](examples/README.md#standalone-support-widget)

Run `npm run demo` after installing the repository dependencies. Open the
[HTML visitor](http://127.0.0.1:5189/plain-html/) and the
[React agent](http://127.0.0.1:5189/?view=http&identity=agent) in separate
windows. Use sample data. Restarting the demo clears messages and files.

Conversation search filters the list supplied by your app. For full-text
message search, query your service. Histories render all rows by default.
[Virtualization](src/components/MessageList/README.md) is optional.

## Contributing

See the [contributing guide](CONTRIBUTING.md) to run Storybook, test changes,
and open a pull request.
<a name="run-the-playground-inside-the-reglyph-landing-page"></a>The [examples guide](examples/README.md#run-the-playground-inside-the-reglyph-landing-page)
also covers the Reglyph landing page integration.

## License

[MIT](LICENSE) © [Reglyph](https://reglyph.dev/)

The standalone script bundles React, React DOM and Scheduler (MIT) and
`@bem-react/classname` (MPL-2.0). Distribute `dist/THIRD_PARTY_NOTICES.txt`
alongside the script. The default UI uses system fonts and inline SVG icons.
