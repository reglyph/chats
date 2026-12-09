# MessageGroup

Wrap adjacent messages from one author in a group. The optional `avatar`
slot renders once at the bottom of the group. Mark the avatar as decorative
when the sender’s name is already present in the message.

```tsx
import { Avatar, Message, MessageGroup } from '@reglyph/chats';

<MessageGroup avatar={<Avatar decorative name="Taylor" />}>
  <Message type="incoming">
    <Message.Sender name="Taylor" />
    <Message.Body>Welcome back!</Message.Body>
  </Message>
  <Message type="incoming">
    <Message.Body>How can I help?</Message.Body>
  </Message>
</MessageGroup>;
```

The default `type="incoming"` puts the avatar at inline start. Use
`type="outgoing"` to put it at inline end. Each child controls its own
content and direction. Replace the avatar with your own node or omit it
to reclaim that space. Set `--rg-message-gap` to change the gap between
rows. Native attributes and the ref apply to the group div.

The host decides where a group starts and ends. Keep system messages and
day separators outside the group. See [MessageList](../MessageList) for
grouping chronological data.
