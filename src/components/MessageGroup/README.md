# MessageGroup

Places one avatar beside consecutive messages from the same person.

## Usage

```tsx
import { Avatar, Message, MessageGroup } from '@reglyph/chats';

<MessageGroup avatar={<Avatar decorative name="Taylor" />}>
  <Message type="incoming">
    <Message.Sender name="Taylor" />
    <Message.Body>Welcome back!</Message.Body>
  </Message>
  <Message type="incoming">How can I help?</Message>
</MessageGroup>;
```

Match each child’s direction to the group. Keep day separators and system messages outside it. [MessageList](../MessageList/README.md) groups messages automatically.

## API Reference

The ref and native attributes go to `<div role="group">`.

| Prop       | Type                       | Default      | Description                               |
| ---------- | -------------------------- | ------------ | ----------------------------------------- |
| `type`     | `"incoming" \| "outgoing"` | `"incoming"` | Positions the avatar at the start or end. |
| `avatar`   | `ReactNode`                | —            | Shared avatar beside the last message.    |
| `children` | `ReactNode`                | —            | Messages in reading order.                |
