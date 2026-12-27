# ChatContainer

Arranges a header, message history and composer in a themed chat panel.

## Usage

```tsx
import { ChatContainer, ChatHeader, MessageList } from '@reglyph/chats';
import '@reglyph/chats/styles.css';

<ChatContainer aria-label="Orders" accent="blue" height={420}>
  <ChatHeader heading="Orders" />
  <MessageList messages={messages} />
</ChatContainer>;
```

Give the panel a height so the message list can scroll. A number sets
pixels. A CSS length such as `height="60dvh"` also works. The `height` prop
takes precedence over `style.height`. Inside [SupportWidget](../SupportWidget/README.md),
omit `height` to fill the panel. The chat inherits the widget’s theme and
accent unless you override them.

When reusing a panel, set `conversationId={activeId}` or change the React
`key` on the container. Changing this ID remounts its children, including
local text, files, replies and history anchors. Replacing only the messages
does not identify a new conversation. Store controlled drafts by ID to
restore them when you return.

## Time zone and message display

Set `locale` and `timeZone` on one panel or share them with `ChatProvider`.
This example formats dates in German and groups messages by day in Berlin.

```tsx
import { ChatContainer, ChatProvider, MessageList } from '@reglyph/chats';

<ChatProvider locale="de-DE" timeZone="Europe/Berlin">
  <ChatContainer height={420}>
    <MessageList
      messages={messages}
      labels={{ today: 'Heute', yesterday: 'Gestern' }}
    />
  </ChatContainer>
</ChatProvider>;
```

- Pass ISO timestamps with `Z` or an offset. `locale` formats dates, times and
  tooltips. Translate actions and relative headings with `labels`.
- Nested panels inherit locale, time zone, date separators, message animation
  and scrollbar preferences. Pass `theme` and `accent` to each nested panel.
  A surrounding `SupportWidget` supplies defaults for both.
- Set `timeZone="default"` to use the browser's
  zone. Unsupported zones also fall back to local time. Invalid locales inherit
  the parent locale.
- Server rendering uses calendar dates and defaults to UTC. After hydration,
  the browser applies local time and relative headings. Set an explicit zone
  for consistent day boundaries.
- Pass the result of `useDialogTime()` to `DialogList` as `formatTime` to
  show times for today's chats and dates for older ones.
- Override `dateSeparators` or `messageAnimation` on an individual
  [MessageList](../MessageList/README.md#dates-and-animation).

## Open a popup

Use `ChatPopup` for a nonmodal menu or photo preview. Keep its anchor mounted
so Escape can restore focus. The popup closes on Escape or when the user
clicks or focuses outside it. Focusing the anchor alone leaves the popup
open, so let the trigger toggle it. If your own **Close** button unmounts
the popup, restore focus to the anchor in that handler.

A nested control can consume Escape first.
For example, pressing Escape in a search field clears its text before a
second press closes the popup.

```tsx
import { useState, type MouseEvent, type ReactNode } from 'react';
import { ChatPopup } from '@reglyph/chats';

function Actions({ children }: { children: ReactNode }) {
  const { anchor, toggle, dismiss, close } = useActionsPopup();

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={!!anchor}
        onClick={toggle}
      >
        Actions
      </button>
      {anchor && (
        <ChatPopup
          anchor={anchor}
          dismiss={dismiss}
          aria-label="Conversation actions"
        >
          {children}
          <button type="button" onClick={close}>
            Close
          </button>
        </ChatPopup>
      )}
    </>
  );
}

function useActionsPopup() {
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);

  function toggle(event: MouseEvent<HTMLButtonElement>) {
    setAnchor(anchor ? null : event.currentTarget);
  }

  function dismiss() {
    setAnchor(null);
  }

  function close() {
    dismiss();
    anchor?.focus({ preventScroll: true });
  }

  return { anchor, toggle, dismiss, close };
}
```

## Custom colors

Set both `--rg-accent` and `--rg-on-accent` to keep action labels legible.

```tsx
<ChatContainer style={{ '--rg-accent': '#171717', '--rg-on-accent': '#fff' }}>
  {children}
</ChatContainer>
```

## API Reference

The ref and native attributes go to `<section>`. Import `chatAccents` for the list of presets.

| Prop               | Type                          | Default      | Description                                                                                      |
| ------------------ | ----------------------------- | ------------ | ------------------------------------------------------------------------------------------------ |
| `height`           | `CSSProperties['height']`     | CSS          | Pixels or a CSS length. Overrides `style.height` when present.                                   |
| `conversationId`   | `string \| number`            | —            | Remount children when the active conversation changes.                                           |
| `children`         | `ReactNode`                   | —            | Chat parts in display order.                                                                     |
| `locale`           | `string`                      | `"en-GB"`    | BCP 47 language tag for the clock, dates and tooltips.                                           |
| `timeZone`         | `string`                      | `"default"`  | IANA zone such as `"Europe/Berlin"`, or the client clock.                                        |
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
