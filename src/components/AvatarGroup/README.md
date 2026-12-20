# AvatarGroup

Groups team avatars and shows a count for the people who do not fit.

## Usage

```tsx
import { Avatar, AvatarGroup } from '@reglyph/chats';

<AvatarGroup limit={2} aria-label="Order support">
  <Avatar name="Sam Reed" />
  <Avatar name="Alex Kim" />
  <Avatar name="Mia Lee" />
</AvatarGroup>;
```

This shows two avatars and “+1”. Use [Avatar](../Avatar/README.md) as a direct child for each person.

## API Reference

The ref and native attributes go to a `<span role="group">`. An empty group renders nothing.

| Prop              | Type                           | Default          | Description                                            |
| ----------------- | ------------------------------ | ---------------- | ------------------------------------------------------ |
| `children`        | `ReactNode`                    | —                | Avatars in display order.                              |
| `limit`           | `number`                       | `3`              | Maximum number of visible avatars.                     |
| `formatRemaining` | `(count: number) => ReactNode` | +N               | Renders the hidden count. Include an accessible label. |
| `aria-label`      | `string`                       | `"Support team"` | Identifies the group.                                  |
