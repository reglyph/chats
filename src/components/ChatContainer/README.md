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

## Time zone and message display

Set `timeZone` on one panel or share settings across panels and standalone
lists with `ChatProvider`. A nested panel inherits omitted settings.

```tsx
import { ChatContainer, ChatProvider, MessageList } from '@reglyph/chats';

<ChatProvider
  locale="ru-RU"
  timeZone="Europe/Moscow"
  dateSeparators="relative"
  messageAnimation="slide"
>
  <ChatContainer>
    <MessageList messages={messages} />
  </ChatContainer>
  <ChatContainer timeZone="default">
    <MessageList messages={localMessages} dateSeparators="date" />
  </ChatContainer>
</ChatProvider>;
```

Pass ISO timestamps with a UTC suffix or offset. The clock uses the selected
IANA time zone for message times, native tooltips, dialog cards and day
boundaries. `"default"` and unsupported zones use the client's time zone.
Server-rendered chats use calendar dates and fall back to UTC when no zone
is specified. After hydration, the browser applies local time and relative
headings. Pass an explicit zone to keep the same clock on both sides.

`locale` sets the language and date format for times, calendar headings and
tooltips. Invalid language tags fall back to the inherited locale. Supply
translations for actions and relative headings through each component's
`labels` prop.

For an inbox, call `const formatTime = useDialogTime()` inside your component
and pass `formatTime` to `DialogList`. It shows the time for today's chats
and the date for other days in the provider's time zone.

Automatic headings show **Today**, **Yesterday** or the calendar date.
Choose `"date"` for dates alone or `false` to hide headings. New messages
fade in unless the reader prefers reduced motion. A [MessageList](../MessageList/README.md)
can override both settings.

## Open a popup

Use `ChatPopup` for a nonmodal menu or photo preview. Keep its anchor mounted
so Escape can restore focus. The popup closes on Escape or when the user
clicks or focuses outside it. A nested control can consume Escape first.
For example, pressing Escape in a search field clears its text before a
second press closes the popup.

```tsx
import { useState, type ReactNode } from 'react';
import { ChatPopup } from '@reglyph/chats';

function Actions({ children }: { children: ReactNode }) {
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={!!anchor}
        onClick={(event) => setAnchor(anchor ? null : event.currentTarget)}
      >
        Actions
      </button>
      {anchor && (
        <ChatPopup
          anchor={anchor}
          dismiss={() => setAnchor(null)}
          aria-label="Conversation actions"
        >
          {children}
        </ChatPopup>
      )}
    </>
  );
}
```

## Custom colors

Set both `--rg-accent` and `--rg-on-accent` to keep action labels legible.

```tsx
<ChatContainer style={{ '--rg-accent': '#08776b', '--rg-on-accent': '#fff' }}>
  {children}
</ChatContainer>
```

## API Reference

The ref and native attributes go to `<section>`. Import `chatAccents` for the list of presets.

| Prop               | Type                          | Default      | Description                                                                                      |
| ------------------ | ----------------------------- | ------------ | ------------------------------------------------------------------------------------------------ |
| `children`         | `ReactNode`                   | —            | Chat parts in display order.                                                                     |
| `locale`           | `string`                      | `"en-GB"`    | BCP 47 language tag for the clock, dates and tooltips.                                           |
| `timeZone`         | `string`                      | `"default"`  | IANA zone such as `"Asia/Tokyo"`, or the client clock.                                           |
| `dateSeparators`   | `DateSeparators`              | `"relative"` | Use `"relative"`, `"date"` or `false`.                                                           |
| `messageAnimation` | `MessageAnimation`            | `"fade"`     | Use `"fade"`, `"slide"`, `"scale"` or `false`.                                                   |
| `withScrollbar`    | `boolean`                     | `true`       | Show [overlay scrollbars](../ChatScrollbar/README.md) on hover. Lists can override this setting. |
| `theme`            | `"light" \| "dark"`           | `"light"`    | Color scheme for this conversation.                                                              |
| `accent`           | `ChatAccent`                  | Theme colors | Choose `red`, `orange`, `lime`, `mint`, `blue`, `violet` or `pink`.                              |
| `style`            | `ChatContainerProps["style"]` | —            | Dimensions, inline styles and `--rg-*` variables.                                                |
| `aria-label`       | `string`                      | `"Chat"`     | Name the panel when several chats are visible.                                                   |

### ChatPopup

| Prop         | Type                | Default      | Description                                          |
| ------------ | ------------------- | ------------ | ---------------------------------------------------- |
| `anchor`     | `HTMLElement`       | **Required** | Position the popup relative to this element.         |
| `dismiss`    | `() => void`        | **Required** | Remove the popup from the tree.                      |
| `placement`  | `"below" \| "over"` | `"below"`    | Align below the anchor or center over it.            |
| `aria-label` | `string`            | —            | Provide an accessible name or use `aria-labelledby`. |
