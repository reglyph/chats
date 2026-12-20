# ChatContainer

Arranges a header, message history and composer in a themed chat panel.

## Usage

```tsx
import { ChatContainer, ChatHeader, MessageList } from '@reglyph/chats';
import '@reglyph/chats/styles.css';

<ChatContainer aria-label="Orders" accent="mint" style={{ height: 420 }}>
  <ChatHeader heading="Orders" />
  <MessageList messages={messages} />
</ChatContainer>;
```

Give the panel a height so the message list can scroll. Inside [SupportWidget](../SupportWidget/README.md), it inherits the widget’s theme and accent unless you override them.

## Custom colors

Set both `--rg-accent` and `--rg-on-accent` to keep action labels legible.

```tsx
<ChatContainer style={{ '--rg-accent': '#08776b', '--rg-on-accent': '#fff' }}>
  {children}
</ChatContainer>
```

## API Reference

The ref and native attributes go to `<section>`. Import `chatAccents` for the list of presets.

| Prop         | Type                          | Default      | Description                                                         |
| ------------ | ----------------------------- | ------------ | ------------------------------------------------------------------- |
| `children`   | `ReactNode`                   | —            | Chat parts in display order.                                        |
| `theme`      | `"light" \| "dark"`           | `"light"`    | Color scheme for this conversation.                                 |
| `accent`     | `ChatAccent`                  | Theme colors | Choose `red`, `orange`, `lime`, `mint`, `blue`, `violet` or `pink`. |
| `style`      | `ChatContainerProps["style"]` | —            | Dimensions, inline styles and `--rg-*` variables.                   |
| `aria-label` | `string`                      | `"Chat"`     | Name the panel when several chats are visible.                      |
