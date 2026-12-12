# Loader

Use one status for the current request. The default `Loading` label sits
between two static placeholder bubbles. Set `compact` to show just the
label, for example above the existing messages while an older page loads.

```tsx
import { Loader } from '@reglyph/chats';

<Loader compact label="Loading earlier messages" />;
```

Children replace the label and placeholders. In this case `label` names
the status for assistive technology. Use `aria-live="off"` if another
region already announces the request.

```tsx
<Loader label="Loading orders">
  <span aria-hidden="true">Checking order history…</span>
</Loader>
```

The host starts the request and removes the loader on completion. Native
attributes, styles and the forwarded ref apply to the status div.
