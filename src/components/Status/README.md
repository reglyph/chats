# Status

Display a host-supplied presence value alongside a name. The component
renders a span and forwards native attributes and its ref. When `status`
is absent, it renders nothing.

```tsx
import { Status } from '@reglyph/chats';

<Status status="dnd" label="In a meeting" compact />;
```

The defaults for `online`, `offline` and `dnd` are “Online”, “Offline” and
“Do not disturb”. `compact` visually hides the text while keeping the
accessible label. Replace the decorative shape with `indicator` or pass
`null` to show only the label. The host supplies presence updates.
