# Message

Compose a bubble from the parts your app needs. The host chooses the language, time zone and delivery label.

```jsx
import { Message } from '@reglyph/chats';
import '@reglyph/chats/styles.css';

export function Reply({ author, text, sentAt, localTime, status }) {
  return (
    <Message type="incoming">
      <Message.Sender name={author} />
      <Message.Body>{text}</Message.Body>
      <Message.Meta>
        <Message.Time dateTime={sentAt}>{localTime}</Message.Time>
        {status}
      </Message.Meta>
    </Message>
  );
}
```

## Parts

| Component        | Element | Usage                                                                                       |
| ---------------- | ------- | ------------------------------------------------------------------------------------------- |
| `Message`        | `div`   | Set `type` to `incoming`, `outgoing` or `system`.                                           |
| `Message.Sender` | `span`  | Pass the author's display name as `name`.                                                   |
| `Message.Body`   | `div`   | Supply plain text or custom React content. Text preserves line breaks and wraps long words. |
| `Message.Meta`   | `div`   | Place time and status after the body. They move to the next line if space runs out.         |
| `Message.Time`   | `time`  | Supply an ISO 8601 `dateTime` and the formatted time as children.                           |

Each part accepts native attributes, a ref, `className` and `style`. The same parts are available as `MessageSender`, `MessageBody`, `MessageMeta` and `MessageTime`. The sender and body use `dir="auto"` by default.

Use a system message for a centered separator, such as `<Message type="system">Today</Message>`. Incoming and outgoing bubbles follow the surrounding text direction. Set `--rg-message-max-width` and `--rg-radius-message` on a parent to customize their width and corners.
