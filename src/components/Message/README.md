# Message

Builds a single message from a sender, body, timestamp and delivery status.

## Usage

```tsx
import { Message } from '@reglyph/chats';

<Message type="incoming">
  <Message.Sender name="Ari" />
  <Message.Body>Can I pick up my order?</Message.Body>
  <Message.Meta>
    <Message.Time dateTime="2026-03-15T13:05:00Z" />
  </Message.Meta>
</Message>;
```

Use `type="system"` for centered notices. To render a conversation from data, use [MessageList](../MessageList/README.md).

## API Reference

Each part forwards its ref and native attributes. The parts also have named exports, such as `MessageBody`.

### Message

| Prop       | Type                                   | Default      | Description                                    |
| ---------- | -------------------------------------- | ------------ | ---------------------------------------------- |
| `type`     | `"incoming" \| "outgoing" \| "system"` | **Required** | Controls alignment and bubble appearance.      |
| `children` | `ReactNode`                            | —            | Text or message parts inside the root `<div>`. |

### Message.Sender

| Prop   | Type                       | Default      | Description                              |
| ------ | -------------------------- | ------------ | ---------------------------------------- |
| `name` | `string`                   | **Required** | Author’s display name inside a `<span>`. |
| `dir`  | `"auto" \| "ltr" \| "rtl"` | `"auto"`     | Text direction for the name.             |

### Message.Body

| Prop       | Type                       | Default  | Description                              |
| ---------- | -------------------------- | -------- | ---------------------------------------- |
| `children` | `ReactNode`                | —        | Text or custom content inside a `<div>`. |
| `dir`      | `"auto" \| "ltr" \| "rtl"` | `"auto"` | Text direction for the content.          |

### Message.Meta

| Prop       | Type        | Default | Description                                               |
| ---------- | ----------- | ------- | --------------------------------------------------------- |
| `children` | `ReactNode` | —       | Time, delivery status or actions in the metadata `<div>`. |

### Message.Time

The native `title` tooltip includes the date, time and zone from the nearest
[ChatContainer or ChatProvider](../ChatContainer/README.md#time-zone-and-message-display).
Pass your own `title` to override it.

| Prop       | Type        | Default      | Description                             |
| ---------- | ----------- | ------------ | --------------------------------------- |
| `dateTime` | `string`    | **Required** | ISO timestamp for the `<time>` element. |
| `children` | `ReactNode` | HH:mm        | Override the visible time.              |
