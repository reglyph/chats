# ChatSidebar

Use this navigation landmark for the application’s conversation switcher.
It forwards its ref and native attributes to a `nav`. The accessible name
defaults to “Inbox”. Give each landmark a unique name when several are visible.

```tsx
import { ChatSidebar, DialogList, Search } from '@reglyph/chats';

<ChatSidebar aria-label="Order conversations" hidden={showThreadOnly}>
  <Search value={query} onValueChange={setQuery} />
  <DialogList
    items={matches}
    activeId={activeId}
    filtered={Boolean(query.trim())}
    onSelect={select}
  />
</ChatSidebar>;
```

The theme comes from the nearest theme root. The host sets the sidebar width
and decides when to switch from two columns to one. Keep the sidebar mounted
to retain the filter. When returning from a thread, focus its active card
or the search input if that card is filtered out.
See [AgentInbox](../../../examples/playground/AgentInbox.tsx) for refs and
[HttpDemo](../../../examples/playground/HttpDemo.tsx) for the container observer.
