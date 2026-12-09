# TypingIndicator

Keep one status in a hint area outside the message log. Pass the activity
text only while someone is typing. With the built-in styles, an empty
indicator reserves one line to keep the conversation still.

```tsx
import { TypingIndicator } from '@reglyph/chats';

<TypingIndicator>
  {typing && (
    <>
      <strong>{name}</strong> is typing…
    </>
  )}
</TypingIndicator>;
```

The application supplies the activity signal, expiry and localized content.
Use short text to fit the available space. The status announces changes
politely as a unit. Provide a text equivalent for custom graphics. Native
attributes and the ref apply to the div. Set `aria-live="off"` if the host
already announces typing elsewhere.
