# @reglyph/chats

Composable React components for a chat UI. Your application supplies the
messages, owns drafts and decides when to accept a send. The components
work with a local array or your own API.

## Try it locally

Use Node 22.17.0 from `.nvmrc`. Run these commands in a checkout of
[develop](https://github.com/reglyph/chats/tree/develop).

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. Choose **Chats** to search the inbox, pin
or mute conversations and try separate drafts. Edit `chats.json` below the
preview to change contacts and their histories. Each message uses `minutesAgo`
relative to the time you opened the example.

Open **Performance** (`?view=performance`) to generate 1 to 3,000 local
messages. Switch **Virtualization** while scrolling and watch **Rows in DOM**.
**Measure both modes** mounts the same history twice at the current reading
position and reports one timing per mode, including layout. Local sends and
your draft survive changes to the generated sample. The development build
includes React's extra checks. Use `npm run test:performance` after building
for repeatable production measurements.

Use **Customize** in **Chats**, **Support**, **Direct chat** or **Compare** to
change the theme, accent, bubble radius, timestamps and read receipts. In
**Chats**, the controls apply to all conversations in that inbox. **Reset**
restores the selected appearance. Switching modes preserves drafts and messages.

Open **Chat settings** next to the Playground heading to try time zones,
day labels and message animations. In React, set `locale`, `timeZone`, `dateSeparators`
and `messageAnimation` on [ChatContainer or ChatProvider](src/components/ChatContainer/README.md#time-zone-and-message-display).
The default clock uses the client’s time zone.

Press Enter to send or Shift+Enter for a line break. Use the **…** button
to disable input or reject one send. A rejected message stays in the editor
for retry. The examples store messages in memory until the page reloads.
**View code** opens the playground source files with syntax highlighting.

Try the paperclip, drop files onto a chat or paste a screenshot. In **Chat.jsx**,
set `withAttachments={false}` on `ChatInput` to turn attachments off.
The built-in picker returns `files` in `onSend`. Put the resulting descriptors
in `ChatMessage.attachments` to show a photo mosaic and downloadable documents.

Hover over a scrollable history to reveal its draggable scrollbar. The overlay
keeps the full message width. Set `withScrollbar={false}` on `ChatContainer`
or a single `MessageList` to hide it. See [ChatScrollbar](src/components/ChatScrollbar/README.md)
for styling options.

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
origins the static build exposes Support, Direct chat, Chats, Compare and Performance.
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
   Send a message. The outgoing row shows **Confirmation pending**.
   Type another draft and select **Retry**. The client reuses the saved
   request key. Resume polling. Both clients show a single copy and your
   draft stays in the editor. **Reject before saving** produces **Send failed**.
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
See the [example](https://github.com/reglyph/chats/blob/develop/examples/playground/HttpDemo.tsx) and [API guide](https://github.com/reglyph/chats/blob/develop/examples/api/README.md).
The reference client lives in the repository
and stays outside the React bundle. `npm run dev` still runs the local
editor on its own.

### Reply and send a file

1. In the **HTTP** playground, select the reply arrow on a confirmed message.
   Type a caption. Set **Upload handler** to **Custom · hide filenames** and
   enable **Fail next upload**. Pick up to ten sample images and documents
   of up to 10 MiB each. The failure keeps the caption, quote and other files in place.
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
to replace the upload function. The [reference client](https://github.com/reglyph/chats/blob/develop/integration/reference/client.ts)
and [upload callback type](https://github.com/reglyph/chats/blob/develop/integration/reference/files.ts) are examples in this
repository. In your own app, wire [ChatInput](https://github.com/reglyph/chats/blob/develop/src/components/ChatInput/README.md#reply-with-a-file)
to your state through `withAttachments`, `onFilesSelect`, `attachments` and `filePolicy`. Customize
[MessageList](https://github.com/reglyph/chats/blob/develop/src/components/MessageList/README.md#replies-and-attachments)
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

The editor accepts [supported JSX elements and props](https://github.com/reglyph/chats/blob/develop/examples/playground/editor/parseChat.ts),
literal values and the bindings shown in the example. It does not execute
JavaScript expressions or imports. Each file keeps its last valid preview
while you fix errors. **Restore example** restores both files for that chat
and keeps your draft and sent messages. Reloading clears all changes.

- [Conversation](https://github.com/reglyph/chats/blob/develop/examples/playground/Conversation.tsx) wires the controlled draft to a synchronous acceptance callback.
- [Demo](https://github.com/reglyph/chats/blob/develop/examples/playground/Demo.tsx) replaces message content with an [order card](https://github.com/reglyph/chats/blob/develop/examples/playground/OrderCard.tsx) while keeping time and status.
- [Custom CSS](https://github.com/reglyph/chats/blob/develop/examples/playground/unstyled.tsx) uses only [host styles](https://github.com/reglyph/chats/blob/develop/examples/playground/custom.css) and shows a keyboard focus ring on the send button.

## React usage

The development package is private. Run `npm run build` and `npm pack`,
then run `npm install /path/to/reglyph-chats-0.0.3.tgz` in your React app.
The tested React and React DOM pairs are 18.3.1 and 19.1.0. The archive
provides ESM, TypeScript declarations and a separate CSS entry with its
own declaration for strict side-effect imports. Your bundler loads the CSS.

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

### Compose an inbox and a React support widget

The [consumer app](https://github.com/reglyph/chats/blob/develop/scripts/package/consumer.tsx) renders a searchable inbox
next to a support launcher and a host field. The order chat supplies its own
header, order card, send button and asynchronous file handler. The billing
chat keeps the defaults. Run `npm run test:package -- 19.1.0` after building
to exercise this setup in a clean project.

For [long conversations](src/components/MessageList/README.md#long-conversations),
reuse unchanged row objects and consider `<MessageList virtualize messages={rows} />` when
off-screen rows can be unmounted. After `npm run build`, run
`npm run test:performance` with Playwright Chromium installed. It reports
production medians for 3,000 messages and 1,000 dialogs, checks renderer
calls, scroll measurements and the size of the virtualized DOM. It also
measures input latency with 500 messages, 20 arrivals and 30 edits. Each
mode reports the 95th percentile from input to the next animation frame
for three runs after warm-up. Compare timings on the same machine. CI
checks the counts independent of CPU speed.

For an inbox, filter loaded `DialogSummary` values with `Search` and pass
them to `DialogList` inside `ChatSidebar`. Keep the active ID separate from
the filter. Store drafts, quotes, files and reading anchors by session and
conversation. The [agent view](https://github.com/reglyph/chats/blob/develop/examples/playground/AgentInbox.tsx) restores
focus to the selected card or the search field when the filter hides it.

For React support, wrap a conversation in `SupportWidget`. Keep the session
and unread count in the host so they survive minimizing. This example uses
the local `Chat` above. Supply a connected conversation for remote messages.

```tsx
import { useState } from 'react';
import { SupportWidget } from '@reglyph/chats';

export function Support({ unread }: { unread: number }) {
  const [open, setOpen] = useState(false);
  return (
    <SupportWidget
      open={open}
      onOpenChange={setOpen}
      unreadCount={unread}
      theme="dark"
      accent="violet"
    >
      <Chat />
    </SupportWidget>
  );
}
```

Opening focuses the nonmodal panel. Escape inside it returns focus to the
launcher. Closing preserves the mounted children. On sign-out, dispose of
the previous client and unmount its conversation before showing another user.
The [HTTP composition](https://github.com/reglyph/chats/blob/develop/examples/playground/HttpDemo.tsx) shows how to refresh
badges while minimized and mark messages read only when the latest row is visible.

## Components and styling

| Component                                                                                                 | Purpose                                                             |
| --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| [ChatContainer](https://github.com/reglyph/chats/blob/develop/src/components/ChatContainer/README.md)     | Set a height, a light or dark theme and per-instance CSS variables. |
| [ChatHeader](https://github.com/reglyph/chats/blob/develop/src/components/ChatHeader/README.md)           | Supply a heading, avatar, subtitle and actions.                     |
| [MessageList](https://github.com/reglyph/chats/blob/develop/src/components/MessageList/README.md)         | Render a named log with custom content, metadata or entire rows.    |
| [MessageGroup](https://github.com/reglyph/chats/blob/develop/src/components/MessageGroup/README.md)       | Share one avatar across adjacent messages.                          |
| [Separator](https://github.com/reglyph/chats/blob/develop/src/components/Separator/README.md)             | Label a day boundary or unread marker.                              |
| [ChatScrollbar](https://github.com/reglyph/chats/blob/develop/src/components/ChatScrollbar/README.md)     | Style a native keyboard-scrollable viewport.                        |
| [Loader](https://github.com/reglyph/chats/blob/develop/src/components/Loader/README.md)                   | Provide a loading label, skeleton or custom placeholder.            |
| [TypingIndicator](https://github.com/reglyph/chats/blob/develop/src/components/TypingIndicator/README.md) | Announce host-supplied typing text in a reserved line.              |
| [Message](https://github.com/reglyph/chats/blob/develop/src/components/Message/README.md)                 | Compose sender, body, time and other metadata.                      |
| [ChatInput](https://github.com/reglyph/chats/blob/develop/src/components/ChatInput/README.md)             | Control a multiline editor, errors and send button.                 |
| [ChatSidebar](https://github.com/reglyph/chats/blob/develop/src/components/ChatSidebar/README.md)         | Compose inbox navigation and search.                                |
| [DialogList](https://github.com/reglyph/chats/blob/develop/src/components/DialogList/README.md)           | Select a conversation and handle loading, errors and empty results. |
| [DialogCard](https://github.com/reglyph/chats/blob/develop/src/components/DialogCard/README.md)           | Show a preview, last update and unread badge.                       |
| [Search](https://github.com/reglyph/chats/blob/develop/src/components/Search/README.md)                   | Edit and clear a controlled search query.                           |
| [Status](https://github.com/reglyph/chats/blob/develop/src/components/Status/README.md)                   | Pair a presence indicator with an accessible label.                 |
| [AvatarGroup](https://github.com/reglyph/chats/blob/develop/src/components/AvatarGroup/README.md)         | Show team members with an overflow count.                           |
| [SupportWidget](https://github.com/reglyph/chats/blob/develop/src/components/SupportWidget/README.md)     | Control a launcher and nonmodal panel.                              |
| [Avatar](https://github.com/reglyph/chats/blob/develop/src/components/Avatar/README.md)                   | Show an image, initials or a fallback.                              |
| [Image](https://github.com/reglyph/chats/blob/develop/src/components/Image/README.md)                     | Control dimensions, loading priority and corner shape.              |

Use `theme="dark"` on a container or widget. The `accent` presets are
`red`, `orange`, `lime`, `mint`, `blue`, `violet` and `pink`.
For a custom palette set `--rg-accent`,
`--rg-on-accent`, `--rg-radius-message` and `--rg-spacing-base` on a single
instance. See the [theme defaults](https://github.com/reglyph/chats/blob/develop/styles/themes/common/_index.scss).
The package loads no remote fonts.

When migrating from 0.2.0, import `@reglyph/chats/styles.css` explicitly
for the built-in theme. Both `Message.Sender` and `MessageSender` work,
as do `Message.Body` and `MessageBody`. The [migration fixture](https://github.com/reglyph/chats/blob/develop/scripts/package/legacy.tsx)
runs against the published version and the local archive.

`ChatMessage` is now a discriminated union. Use an
intersection such as `ChatMessage & { orderId?: string }` to add fields.
Render callbacks receive the base type. Look up extra fields by stable ID.
Only outgoing messages accept `delivery` and `retryable`. The built-in
metadata includes delivery when supplied. See the [changelog](https://github.com/reglyph/chats/blob/develop/CHANGELOG.md).

## Standalone script preview

After `npm run build`, open [examples/plain-html/index.html](https://github.com/reglyph/chats/blob/develop/examples/plain-html/index.html)
and select **Support**. This standalone prototype only tests loading and
closing a panel. It has no chat service, history or authentication.

To try it on another page, serve `dist/widget.js` from that site and add
one classic script.

```html
<script defer src="/widget.js" data-widget-id="store"></script>
```

See [Contributing](https://github.com/reglyph/chats/blob/develop/CONTRIBUTING.md) for checks and Storybook.
