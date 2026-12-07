# ChatContainer

A flex column that fills the height assigned by its host. Give the section a unique accessible name with `aria-label` or `aria-labelledby`. The ref points to that section. Children control composition and order.

```tsx
import { ChatContainer, ChatHeader } from '@reglyph/chats';
import '@reglyph/chats/styles.css';

<ChatContainer
  aria-label="Orders"
  theme="dark"
  style={{
    'height': 480,
    '--rg-accent': '#efb0db',
    '--rg-radius-message': '12px',
  }}
>
  <ChatHeader heading="Orders" />
</ChatContainer>;
```

The theme defaults to `light`. Set `--rg-accent` together with `--rg-on-accent` for sufficient text contrast. The package scopes its defaults to `[data-rg-theme]`. Use that attribute directly on a custom wrapper for standalone components.
