# ChatScrollbar

Give the viewport a height or constrain it with a flex layout. The default
region is named “Messages” and has `tabIndex={0}` so keyboard users can
focus and scroll it. Provide a distinct label for each viewport.

```tsx
import { ChatScrollbar } from '@reglyph/chats';

<ChatScrollbar aria-label="Order updates" style={{ maxHeight: 320 }}>
  {updates}
</ChatScrollbar>;
```

The ref and native `onScroll` handler target the scrollable div. The browser
handles wheel, touch and keyboard input. Use [MessageList](../MessageList)
for automatic following and history anchoring.

Override `--rg-scrollbar-width` (default `thin`), `--rg-scrollbar-thumb`
(default `--rg-accent`) and `--rg-scrollbar-track` (default `transparent`)
on the chat container or `.rg-chat-scrollbar`. Browser and system preferences
can affect the appearance.
