---
title: Exports and types
description: Find the React components, message and attachment types, render callbacks, settings and widget contracts exported by @reglyph/chats.
---

Import public values and types from `@reglyph/chats`. For standard styles,
import `@reglyph/chats/styles.css` once. The links below open the live
examples and prop tables. For a first conversation, start with the
[React quick start](/getting-started/react-quick-start/).

```ts
import {
  ChatInput,
  type ChatInputProps,
  type SendPayload,
} from '@reglyph/chats';
```

## From draft to history

1. [ChatInput](/components/chat-input/) calls `onSend` with a
   [SendPayload](/components/chat-input/#what-onsend-receives).
   The text keeps its original whitespace. A reply adds `replyToId`.
2. Your handler sends the draft, checks the response and updates your
   history. Return the Promise so the composer can track the request.
3. [MessageList](/components/message-list/) renders your new array of
   [ChatMessage](/guides/connecting-your-api/#saved-messages) rows, oldest first.
   A saved `Quote` contains the original ID and either an author and excerpt
   or the unavailable state. `Delivery` applies only to outgoing rows.

| Component                                              | Related types and behavior                                                                                                                                       |
| ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [ChatContainer](/components/chat-container/)           | `ChatContainerProps` sets height, appearance and a shared reply scope. A new `conversationId` remounts its children.                                             |
| [ChatHeader](/components/chat-header/)                 | `ChatHeaderProps` supplies the heading, avatar, subtitle and actions.                                                                                            |
| [ChatInput](/components/chat-input/#api-reference)     | `ChatInputProps` describes the composer. For wrappers that support both draft modes, use [ComponentProps](/components/chat-input/#wrap-chatinput-in-typescript). |
| [MessageList](/components/message-list/#api-reference) | `MessageListProps` covers history, actions and rendering. `MessageAnchor` stores the visible row ID, its offset in CSS pixels and an optional new-message flag.  |
| [ChatScrollbar](/components/chat-scrollbar/)           | `ChatScrollbarProps` controls the viewport. The message and dialog lists also accept its `style` and `withScrollbar`.                                            |
| [Loader](/components/loader/)                          | `LoaderProps` lets you supply a loading indicator or a skeleton.                                                                                                 |
| [TypingIndicator](/components/typing-indicator/)       | `TypingIndicatorProps` takes the announcement text from your app.                                                                                                |

## Files

- [FilePolicy](/components/chat-input/#pick-several-files) sets `accept`,
  `maxBytes` per file and optional `maxFiles` per message. The built-in
  picker sends browser `File` objects. Use `FormData` to transfer their contents.
- [DraftAttachment](/guides/attachments/#upload-states) describes a
  controlled upload. Use `uploading` with a name, `failed` with a name
  and error, or `ready` with the uploaded `file`.
- [Attachment](/guides/attachments/#attachment) describes a file in
  history. `createLocalAttachment(file)` creates one for a local preview.
  Call `URL.revokeObjectURL(attachment.url)` when the app no longer uses it.
  The generated URL only works in the browser that created it.

## Compose a message

[Message](/components/message/) accepts `MessageProps`. Its `MessageType`
is `incoming`, `outgoing` or `system`. You can use each part through
`Message` or import it directly.

| Part             | Direct import   | Props                |
| ---------------- | --------------- | -------------------- |
| `Message.Sender` | `MessageSender` | `MessageSenderProps` |
| `Message.Body`   | `MessageBody`   | `MessageBodyProps`   |
| `Message.Meta`   | `MessageMeta`   | `MessageMetaProps`   |
| `Message.Time`   | `MessageTime`   | `MessageTimeProps`   |

Use [MessageGroup](/components/message-group/) with `MessageGroupProps`
for adjacent bubbles and [Separator](/components/separator/) with
`SeparatorProps` for a custom boundary.

[Custom rendering](/customization/custom-components/) lets you change a part
without rebuilding a whole conversation. `MessageRenderProps` gives you the
message and `defaultNode`. `SendButtonRenderProps` and its alias
`ChatInputButtonRenderProps` give you a default button and `buttonProps`.
Forward the latter to the native button, including its ref and accessible name.

## Inbox and presence

| Component                                                                  | Related types and behavior                                                                                                                             |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [ChatSidebar](/components/chat-sidebar/)                                   | `ChatSidebarProps` passes native attributes to the inbox navigation.                                                                                   |
| [Search](/components/search/)                                              | `SearchProps` pairs a query with `onValueChange`. Filter your data before giving it to the list.                                                       |
| [DialogList](/components/dialog-list/)                                     | `DialogListProps` describes selection and states. `DialogCardRenderProps` supplies the item, active flag, select handler, card props and default node. |
| [DialogCard](/components/dialog-card/)                                     | `DialogCardProps` renders a [DialogSummary](/components/dialog-card/#dialogsummary). Give each summary a stable `id`, `title` and `unreadCount`.       |
| [Status](/components/status/)                                              | `StatusProps` renders a `PresenceStatus` of `online`, `offline` or `dnd`.                                                                              |
| [Avatar](/components/avatar/) and [AvatarGroup](/components/avatar-group/) | `AvatarProps` handles photo and fallback. `AvatarGroupProps` controls the visible count.                                                               |
| [Image](/components/image/)                                                | `ImageProps` includes the required alt text. `ImageVariants` describes shapes. `ImageRef` is a ref to the native image.                                |

## Settings, labels and styling

[ChatProvider](/components/chat-container/#time-zone-and-message-display)
scopes formatting and animation. `ChatProviderProps` adds children to
`ChatSettings`. Both the provider and the container accept `locale`,
`timeZone`, `dateSeparators` (`DateSeparators`) and `messageAnimation`
(`MessageAnimation`). `useDialogTime()` returns a formatter that takes
an ISO timestamp and shows a time today or a date on other days.

Pass a partial `labels` object to override just the strings you need.
Use `ChatInputLabels`, `MessageListLabels`, `DialogListLabels` and
`SupportWidgetLabels` for the corresponding React components. Preserve
formatter callbacks such as `replyingTo`.

```tsx
function replyingTo(name: string) {
  return 'Reply to ' + name;
}

const labels = { replyingTo };

<ChatInput onSend={send} labels={labels} />;
```

[Themes](/customization/themes/) use `ChatTheme` for light or dark and
`ChatAccent` for the color. `chatAccents` lists the available presets.
Use [CSS variables](/customization/css-variables/) for finer changes.

For [unstyled layouts](/customization/unstyled-mode/), `cn` builds class
names without a prefix. `block` includes `NAMESPACE` (`rg-`). `CnBlock`
is the resulting class builder type and `CnMods` describes modifiers.
`modsClassName` returns everything after the first whitespace in a class
string, including any extra classes.

## Support panels and the script

- [ChatPopup](/components/chat-container/#open-a-popup) takes `ChatPopupProps`
  for an anchored, nonmodal popup.
- [SupportWidget](/components/support-widget/) takes `SupportWidgetProps`.
  Your app controls the panel. `LauncherRenderProps` supplies the open state,
  unread count, button props and default launcher.
- The [standalone script](/html-widget/installation/) creates
  `window.ReglyphChats`. `ReglyphChats` is the type of this global.
  [WidgetOptions](/html-widget/javascript-api/) selects either `api` or
  `adapter`. `WidgetHandle` controls one instance. `WidgetAppearance` covers
  theme, locale and `WidgetLabels`.
- [SupportAdapter](/html-widget/javascript-api/#connect-a-custom-api)
  describes a custom transport. `RequestContext` carries `dialogId` and
  an abort signal. `RemoteMessage` is a transport row. `AdapterError`
  describes the scope, code and retry status of a failure.
  The [HTTP service](/html-widget/http-api/) has its own wire format.

The script manages its own client. `ChatClient` and `Inbox` are internal
implementation details. Use the script's public handle or keep your own
data in a React application.
