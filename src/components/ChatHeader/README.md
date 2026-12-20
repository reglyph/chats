# ChatHeader

Displays the conversation title, identity and actions above the messages.

## Usage

```tsx
import { Avatar, ChatHeader, Status } from '@reglyph/chats';

<ChatHeader
  avatar={<Avatar decorative name="Alex Kim" />}
  heading="Alex Kim"
  subtitle={<Status status="online" />}
/>;
```

Pass a heading element such as `<h2>` when the title belongs in the page outline.

## API Reference

The ref and native attributes go to `<header>`.

| Prop       | Type        | Default      | Description                                       |
| ---------- | ----------- | ------------ | ------------------------------------------------- |
| `heading`  | `ReactNode` | **Required** | Conversation title.                               |
| `avatar`   | `ReactNode` | —            | Photo, initials or team avatars before the title. |
| `subtitle` | `ReactNode` | —            | Secondary text or presence below the title.       |
| `actions`  | `ReactNode` | —            | Controls at the end of the header.                |
