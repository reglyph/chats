# Separator

Use a separator between message groups to mark a day or unread boundary.
Supply the label as text or pass your own markup. The host chooses the
date format and time zone.

```tsx
import { Separator } from '@reglyph/chats';

<Separator>
  <time dateTime="2026-01-03">Saturday, January 3</time>
</Separator>;
```

The default div preserves the semantics of its children. The horizontal
rules are decorative. Keep the label readable without color. Override
`--rg-border` and `--rg-text-muted` for custom themes. Native attributes
and the forwarded ref apply to the div.
