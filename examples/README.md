# Reglyph Chats examples

[Online playground](https://reglyph.dev/playground) · [Documentation](https://docs.reglyph.dev/chats/) · [Local demo](#exchange-messages-over-http)

## React usage

Install the package in your app.

```sh
npm install @reglyph/chats
```

Start with [Chat.tsx](../README.md#quick-start). Use matching `react` and
`react-dom` versions (`^18.3.1` or `^19.1.0`). Import components and types
from `@reglyph/chats` and load `@reglyph/chats/styles.css` once.

| Task                                          | Example                                                                                 |
| --------------------------------------------- | --------------------------------------------------------------------------------------- |
| Control a draft and reject a send             | [Conversation.tsx](playground/Conversation.tsx)                                         |
| Render an order inside a message              | [Demo.tsx](playground/Demo.tsx) and [OrderCard.tsx](playground/OrderCard.tsx)           |
| Search conversations and keep drafts separate | [AgentInbox.tsx](playground/AgentInbox.tsx) and [HttpDemo.tsx](playground/HttpDemo.tsx) |
| Show a floating React support panel           | [WidgetPreview.tsx](playground/WidgetPreview.tsx)                                       |
| Use your own CSS                              | [unstyled.tsx](playground/unstyled.tsx) and [custom.css](playground/custom.css)         |
| Connect a plain HTML page                     | [Automatic tag](plain-html/index.html) or [manual adapter](plain-html/adapter.js)       |

## Compose an inbox and a React support widget

The [consumer app](../scripts/package/consumer.tsx) uses the public npm
exports for an inbox, file uploads and a support panel.

- Filter `DialogSummary` values before passing them to `DialogList`. Keep the
  active ID independent of search. Store drafts, uploads and scroll anchors
  by user and conversation.
- Wrap a chat in [SupportWidget](../src/components/SupportWidget/README.md).
  Control `open`, `onOpenChange` and `unreadCount`. Minimizing keeps the
  conversation mounted. Clear the session on sign-out.
- For [long histories](../src/components/MessageList/README.md#long-conversations),
  reuse unchanged rows and enable `virtualize` when off-screen rows can unmount.

## Components and styling

Set `theme="dark"` or `accent="mint"` on one panel. Override
[CSS variables](https://docs.reglyph.dev/chats/customization/css-variables/)
for custom colors and spacing. Use `locale="de-DE"` and `timeZone="Europe/Berlin"`
on [ChatContainer or ChatProvider](../src/components/ChatContainer/README.md#time-zone-and-message-display)
to format dates in German and group messages by Berlin time.

See the [component reference](../README.md#components-and-styling) and
[migration guide](https://docs.reglyph.dev/chats/migration/).

## Try it locally

The playground and demo API live in this repository. From the repository
root, use Node.js from `.nvmrc` and run the following commands.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. Choose **Chats** for the inbox, **Compare** for
two conversations or **Performance** to compare virtualization with up to
3,000 messages. Use **Chat settings** to change the time zone, date
separators or message animation.

### Live editor

Edit [Chat.jsx](playground/editor/parseChat.ts) and `messages.json` in a
conversation, or [Chats.jsx](playground/editor/parseChats.ts) and `chats.json`
in the inbox. Each message needs a unique ID, a type, text and an ISO
timestamp with an offset. Inbox examples use `minutesAgo` relative to the
time you opened the page.

The editor accepts supported JSX props and literal values. It keeps the last
valid preview when parsing fails. Use **Restore example** to reset the files
or **Undo** to recover your edits. Reloading clears local state.

## Exchange messages over HTTP

After `npm ci`, run `npm run demo` at the repository root. Open the
[visitor](http://127.0.0.1:5189/?view=http&identity=visitor) and select
**Open as agent**. Use sample data only. Restarting the in-memory
[API](api/README.md) clears messages and files.

1. Send a question, then reply as the agent. Scroll up to load older pages.
   Select **New messages** to return to the newest row.
2. Pause polling and set **Next send** to **Drop after saving**. Send a
   message, type a second draft and select **Retry**. Resume polling. Each
   side should show one copy of the message and the new draft should remain.
3. Disable **Idempotent sends** and repeat. This resets the session.
   Select **Check history** to confirm the saved message without resending.

See the [reference client](../integration/reference/client.ts) for the send
queue, separate drafts and retries.

## Reply and send a file

In the HTTP demo, reply to a confirmed message and enter a caption. Set
**Upload handler** to **Custom · hide filenames** and enable **Fail next upload**.
Attach sample images or documents, then select **Retry upload**. Send the
message and open the quote in the other window.

The [custom uploader](playground/HttpDemo.tsx) renames files and preserves
their contents. For your own uploads, pass `onFilesSelect`, `attachments`
and `filePolicy` to [ChatInput](../src/components/ChatInput/README.md#upload-before-sending).
See the [attachment guide](https://docs.reglyph.dev/chats/guides/attachments/).

## Standalone support widget

[Copy the script and notices](https://docs.reglyph.dev/chats/html-widget/installation/)
from the installed npm package. Serve `widget.js` as a classic script and
provide the [standard routes](api/README.md#standalone-widget) under `data-api`.

```html
<script
  defer
  src="/widget.js"
  data-widget-id="store"
  data-api="/api/support"
></script>
```

For a different backend, set `data-auto="false"` and
[mount with an adapter](https://docs.reglyph.dev/chats/html-widget/javascript-api/).
Call `destroy()` before switching users.

To try both modes locally, run `npm run demo`. Open the
[agent inbox](http://127.0.0.1:5189/?view=http&identity=agent) alongside
the [single-tag page](http://127.0.0.1:5189/plain-html/) for **Alex Morgan**
or the [manual page](http://127.0.0.1:5189/plain-html/manual.html) for **Guest**.

## Run the playground inside the Reglyph landing page

Check out [reglyph/landing](https://github.com/reglyph/landing) alongside
this repository as `reglyph-landing`. Use `master` for the landing and
`develop` for Chats. Run `npm ci` in both directories and `npm run demo` in
`reglyph-landing`. The [home page](http://127.0.0.1:5188/) opens
[the playground](http://127.0.0.1:5188/playground) on the same origin.
The logo returns home. The integrated HTTP demo uses its own in-memory
service on port 4193. Run `npm run test:landing` here while the site is up.

The site consumes the output of `npm run build:landing` from
`examples/playground/dist-landing/`. Rebuild it with `npm run playground`
in the landing repository after changing the chat source. On other site
origins the static build exposes Support, Direct chat, Chats, Compare and Performance.
The separate `npm run dev` and `npm run demo` commands here still work.
