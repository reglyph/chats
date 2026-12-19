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

### Run the playground inside the Reglyph landing page

Check out [reglyph/landing](https://github.com/reglyph/landing) alongside
this repository as `reglyph-landing`. Use the branches with the landing
integration. Run `npm ci` in both directories and `npm run demo` in
`reglyph-landing`. The [home page](http://127.0.0.1:5188/) opens
[the playground](http://127.0.0.1:5188/playground) on the same origin.
The logo returns home. The integrated HTTP demo uses its own in-memory
service on port 4193. Run `npm run test:landing` here while the site is up.

The site consumes the output of `npm run build:landing` from
`examples/playground/dist-landing/`. Rebuild it with `npm run playground`
in the landing repository after changing the chat source. On other site
origins the static build exposes Support, Direct chat and Compare only.
The separate `npm run dev` and `npm run demo` commands here still work.

### Exchange messages over HTTP

Run `npm run demo` to start the playground and an in-memory API on
different loopback origins. Open the [visitor](http://127.0.0.1:5189/?view=http&identity=visitor)
and choose **Open as agent**. Place the windows side by side. The two
clients start with different API formats and use the same React components.

1. Send a question from the visitor and reply from the agent. Scroll up
   for two older pages. Stay there while the other client sends a message,
   then select **New messages** to jump back and mark it read.
2. Select **Pause polling** and set **Next send** to **Drop after saving**.
   Send a message, type a new draft and select **Retry**. Resume polling.
   Both clients show a single copy and your new draft stays in the editor.
3. Turn off **Idempotent sends** and repeat with polling paused. The client
   shows **Confirmation pending** and offers **Check history**. Sending
   again could create a duplicate.
4. As the agent, select **Guest** in the inbox and start another draft.
   Switch to **Alex Morgan**, then return to **Guest**. Each conversation
   keeps its draft and reading position. On narrow screens, choose **Back**
   to open the inbox. Changing identity, API format or idempotency starts
   a fresh session and clears drafts.
5. In the [support widget](http://127.0.0.1:5189/?view=http&widget=1),
   enter pickup instructions and open the chat. Press Escape, send a reply
   from the agent window and reopen the widget to read it.

Use synthetic data only. Restarting the service clears its history and files.
See the [example](examples/playground/HttpDemo.tsx) and [API guide](examples/api/README.md).
The reference client lives in the repository
and stays outside the React bundle. `npm run dev` still runs the local
editor on its own.

### Reply and send a file

1. In the **HTTP** playground, select the reply arrow on a confirmed message.
   Type a caption. Set **Upload handler** to **Custom · hide filenames** and
   enable **Fail next upload**. Pick a synthetic PNG, JPEG or plain text file
   up to 2 MiB. The failure keeps the caption and quote in place.
2. Select **Retry upload**. The host gives the file a generic name such as
   `image.png` before uploading. It leaves file contents and metadata intact.
   Send with or without a caption. Open the file in the other window and
   select the quote to jump to the original. To test deletion, reply to
   your own message and select **Delete original** in the draft preview.
3. Remove any draft file and choose **Disabled** to see a text-only editor.
   This turns off new selections and retries. Existing uploads can finish
   and ready files stay sendable. Changing the handler affects the next
   selection or retry. Reselect a file to change its uploaded name.

**View code** starts at `HttpDemo.tsx` in HTTP mode. Look for `privateNames`
to replace the upload function. The [reference client](integration/reference/client.ts)
and [upload callback type](integration/reference/files.ts) are examples in this
repository. In your own app, wire [ChatInput](src/components/ChatInput/README.md#reply-with-a-file)
to your state through `onFileSelect`, `attachment` and `filePolicy`. Customize
[MessageList](src/components/MessageList/README.md#replies-and-attachments)
with `renderAttachment`, `renderQuote` and `renderReplyButton`.

### Live editor

Edit **Chat.jsx** below either chat to see changes immediately. Try changing
`heading="Mia Chen"` to `heading="Order support"`, or use `accent="blue"`
to select a matching background and text color. The names `theme`, `accent` and `radius`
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
| [Avatar](src/components/Avatar/README.md)                   | Show an image, initials or a fallback.                              |
| [Image](src/components/Image/README.md)                     | Control dimensions, loading priority and corner shape.              |

Use `theme="dark"` on a container or customize `--rg-accent`,
`--rg-on-accent`, `--rg-radius-message` and `--rg-spacing-base` on a single
instance. See the [theme defaults](styles/themes/common/_index.scss).
The package loads no remote fonts.

When migrating from 0.2.0, import `@reglyph/chats/styles.css` explicitly
for the built-in theme. Both `Message.Sender` and `MessageSender` work,
as do `Message.Body` and `MessageBody`. The [migration fixture](scripts/package/legacy.tsx)
runs against the published version and the local archive.

`ChatMessage` is now a discriminated union. Use an
intersection such as `ChatMessage & { orderId?: string }` to add fields.
Only outgoing messages accept `delivery` and `retryable`. The built-in
metadata includes delivery when supplied. See the [changelog](CHANGELOG.md).

## Standalone script preview

After `npm run build`, open [examples/plain-html/index.html](examples/plain-html/index.html)
and select **Support**. This standalone prototype only tests loading and
closing a panel. It has no chat service, history or authentication.

To try it on another page, serve `dist/widget.js` from that site and add
one classic script.

```html
<script defer src="/widget.js" data-widget-id="store"></script>
```

See [Contributing](CONTRIBUTING.md) for checks and Storybook.
