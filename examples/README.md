# Reglyph Chats examples

[Online playground](https://reglyph.dev/playground) · [Documentation](https://docs.reglyph.dev/chats/) · [Local demo](#exchange-messages-over-http)

## React usage

Install the package in your React app.

```sh
npm install @reglyph/chats
```

Start with [LocalChat.tsx](../website/src/examples/LocalChat.tsx) to send
a message in one tab without a server. For HTTP, use
[QuickChat.tsx](./tanstack-ws/QuickChat.tsx) and point `saveMessage` at your
endpoint. See [installation](../website/src/content/docs/getting-started/installation.md)
for supported React versions and the stylesheet import.

Browse the [documentation examples](../website/src/examples) for each component.
For plain HTML, try the [script tag](../README.md#standalone-support-widget)
with the [HTTP API](../website/src/content/docs/html-widget/http-api.md)
or use the [in-memory adapter](../website/public/widget-demo.js).

## Try TanStack Query over WebSocket

The [two-person demo](./tanstack-ws/README.md) shows the sender's draft and
the saved ID and timestamp from the server. Try a reply, then open the other role in a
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

## Use shadcn/ui

Copy [SupportThread](./shadcn/support-thread.tsx) and [its stylesheet](./shadcn/support-thread.css)
into your components directory. The wrapper uses `buttonVariants` from your Button module, a
conversation ID, messages and the send callback. See the [integration guide](https://docs.reglyph.dev/chats/customization/shadcn/)
for theme mapping and installation.

## Try it locally

Run `npm ci` and `npm run dev` at the repository root to develop components
in Storybook. Follow the [website instructions](../website/README.md) to
preview the documentation playground.

## Exchange messages over HTTP

From the repository root, run `npm ci` and `npm run demo`. Open the
[HTTP quick start](http://127.0.0.1:4192/quick) and
[agent view](http://127.0.0.1:4192/?as=agent) in separate tabs.
Press Enter in the first tab. The [server](./tanstack-ws/server.mjs)
returns the saved row and broadcasts it to the agent.

Use [both views](http://127.0.0.1:4192/) for two-way replies, reconnects and
the [TanStack Query example](./tanstack-ws/README.md). Use sample data only.
The [API guide](https://docs.reglyph.dev/chats/guides/connecting-your-api/)
explains how to map a different backend to the same components.
