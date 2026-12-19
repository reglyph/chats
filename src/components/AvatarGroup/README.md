# AvatarGroup

Group team avatars in a one-to-one support header. The root span forwards
its ref and native attributes. Its default group name is “Support team”.

```tsx
import { Avatar, AvatarGroup } from '@reglyph/chats';

<AvatarGroup limit={2} aria-label="Order support">
  <Avatar name="Sam" />
  <Avatar name="Alex" />
  <Avatar name="Mia" />
</AvatarGroup>;
```

The default `limit` is three. The example shows two avatars and “+1”.
`formatRemaining(count)` replaces the overflow node. Supply an accessible
name for any abbreviation. Use decorative avatars when adjacent text already
names the members. An empty group renders nothing.
