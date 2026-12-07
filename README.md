# @reglyph/chats

Composable React components for a chat UI. Your application supplies the
messages, owns drafts and decides when to accept a send. The components
work with a local array or your own API.

## Try it locally

```sh
npm ci
npm run dev
```

Open the URL printed by Vite and choose **Support**, **Direct chat** or
**Compare**. Customize the theme, accent, bubble radius, timestamps and
read receipts independently for each chat. **Reset** restores the selected
chat’s appearance. Switching modes preserves both drafts and messages.

Press Enter to send or Shift+Enter for a line break. Use the **…** button
to disable input or reject one send. A rejected message stays in the editor
for retry. The examples store messages in memory until the page reloads.
**View code** opens the playground source files with syntax highlighting.

### Live editor

Edit **Chat.jsx** below either chat to see changes immediately. Try changing
`heading="Mia Chen"` to `heading="Order support"`, or replace `accent` with
`'#7baaff'` in the style object. The names `theme`, `accent` and `radius`
follow the Customize controls. Literal values override those controls.
On wide screens, **Side by side** puts the code next to a single chat.
Tab indents code. Press Escape followed by Tab to leave the editor.

Use **messages.json** to edit the sample history. Each message needs a
unique string `id`, a `type` (`incoming`, `outgoing` or `system`), `text`
and an ISO `createdAt` timestamp with a time zone. The `local-` prefix
is reserved for messages sent in the preview.

The editor accepts [supported JSX elements and props](examples/playground/editor/parseChat.ts),
literal values and the bindings shown in the example. It does not execute
JavaScript expressions or imports. Each file keeps its last valid preview
while you fix errors. **Restore example** restores both files for that chat
and keeps your draft and sent messages. Reloading clears all changes.

- [Conversation](examples/playground/Conversation.tsx) wires the controlled draft to a synchronous acceptance callback.
- [Demo](examples/playground/Demo.tsx) replaces message content with an [order card](examples/playground/OrderCard.tsx) while keeping time and status.
- [Custom CSS](examples/playground/unstyled.tsx) uses only [host styles](examples/playground/custom.css) and keeps keyboard focus visible.

## React usage

The development package is private. Run `npm run build` and `npm pack`,
then install the resulting archive in your React app. The tested React and
React DOM pairs are 18.3.1 and 19.1.0.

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
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');

  return (
    <ChatContainer aria-label="Support" style={{ height: 480 }}>
      <ChatHeader heading="Support" />
      <MessageList messages={messages} />
      <ChatInput
        value={draft}
        onValueChange={setDraft}
        onSend={({ text }) => {
          const createdAt = new Date().toISOString();
          setMessages((rows) => [
            ...rows,
            { id: String(rows.length), type: 'outgoing', createdAt, text },
          ]);
          setDraft('');
        }}
      />
    </ChatContainer>
  );
}
```

This append-only example uses the array length as a local ID. For server
history, supply stable unique IDs and ISO timestamps in chronological order.
Clear the draft when the host accepts the send into its queue.

## Components and styling

| Component                                               | Purpose                                                             |
| ------------------------------------------------------- | ------------------------------------------------------------------- |
| [ChatContainer](src/components/ChatContainer/README.md) | Set a height, a light or dark theme and per-instance CSS variables. |
| [ChatHeader](src/components/ChatHeader/README.md)       | Supply a heading, avatar, subtitle and actions.                     |
| [MessageList](src/components/MessageList/README.md)     | Render a named log with custom content, metadata or entire rows.    |
| [Message](src/components/Message/README.md)             | Compose sender, body, time and other metadata.                      |
| [ChatInput](src/components/ChatInput/README.md)         | Control a multiline editor, errors and send button.                 |
| [Avatar](src/components/Avatar/README.md)               | Show an image, initials or a fallback.                              |
| [Image](src/components/Image/README.md)                 | Control dimensions, loading priority and corner shape.              |

Use `theme="dark"` on a container or customize `--rg-accent`,
`--rg-on-accent`, `--rg-radius-message` and `--rg-spacing-base` on a single
instance. See the [theme defaults](styles/themes/common/_index.scss).
The package loads no remote fonts.

When migrating from 0.2.0, import `@reglyph/chats/styles.css` explicitly
for the built-in theme. Both `Message.Sender` and `MessageSender` work,
as do `Message.Body` and `MessageBody`. The [migration fixture](scripts/package/legacy.tsx)
runs against the published version and the local archive.

## Standalone script preview

After `npm run build`, open [examples/plain-html/index.html](examples/plain-html/index.html)
and select **Support**. This standalone prototype only tests loading and
closing a panel. It has no chat service, history or authentication.

To try it on another page, serve `dist/widget.js` from that site and add
one classic script.

```html
<script defer src="/widget.js" data-widget-id="store"></script>
```

See the [delivery decision](docs/decisions/0001-m0-delivery.md) for the
two builds and [Contributing](CONTRIBUTING.md) for checks and Storybook.
