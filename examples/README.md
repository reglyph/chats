# Reglyph Chats examples

[Online playground](https://reglyph.dev/playground) · [Documentation](https://docs.reglyph.dev/chats/) · [Local demo](#exchange-messages-over-http)

## React usage

Install the package in your app.

```sh
npm install @reglyph/chats
```

Start with [Chat.tsx](../README.md#react). Use matching `react` and
`react-dom` versions (`^18.3.1` or `^19.1.0`). Import components and types
from `@reglyph/chats` and load `@reglyph/chats/styles.css` once.

Browse the [documentation examples](../website/src/examples) for each component.
For plain HTML, try the [script tag](../README.md#standalone-support-widget)
with the [HTTP API](../website/src/content/docs/html-widget/http-api.md)
or use the [in-memory adapter](../website/public/widget-demo.js).

## Try TanStack Query over WebSocket

The [two-person demo](./tanstack-ws/README.md) shows the sender's draft and
the receipt from the server. Try a reply, then open the other role in a
separate tab to see both histories update.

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

Set `theme="dark"` or `accent="blue"` on one panel. Override
[CSS variables](https://docs.reglyph.dev/chats/customization/css-variables/)
for custom colors and spacing. Use `locale="de-DE"` and `timeZone="Europe/Berlin"`
on [ChatContainer or ChatProvider](../src/components/ChatContainer/README.md#time-zone-and-message-display)
to format dates in German and group messages by Berlin time.

See the [component reference](../README.md#components-and-styling).

## Try it locally

Run `npm ci` and `npm run dev` at the repository root to develop components
in Storybook. Follow the [website instructions](../website/README.md) to
preview the documentation playground.

## Exchange messages over HTTP

The [landing playground](https://github.com/reglyph/landing/tree/develop/playground)
contains a visitor chat, an agent inbox and a
[standalone widget](https://github.com/reglyph/landing/tree/develop/playground/demo/plain-html).
Follow the [setup instructions](../website/src/content/docs/guides/connecting-your-api.md#run-the-local-demo).
Open the visitor URL and select **Open as agent**.

The [local server](https://github.com/reglyph/landing/blob/develop/playground/demo/api/README.md)
keeps synthetic messages and files in memory. The
[sample client](https://github.com/reglyph/landing/blob/develop/playground/demo/client/client.ts)
supports two wire formats.
Use the [API guide](https://docs.reglyph.dev/chats/guides/connecting-your-api/)
when integrating a real service.
