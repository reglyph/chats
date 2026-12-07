# MessageList

Provide messages in chronological order with stable IDs and ISO timestamps. The default time is HH:mm in the supplied offset. Use `formatTime` to apply the host's locale and time zone. System rows omit the clock.

```tsx
import { MessageList } from '@reglyph/chats';

<MessageList
  aria-label="Order history"
  messages={messages}
  renderBody={({ message, defaultNode }) =>
    orders.has(message.id) ? (
      <OrderCard order={orders.get(message.id)} />
    ) : (
      defaultNode
    )
  }
  renderMeta={({ message, defaultNode }) => (
    <>
      {defaultNode}
      {statusById.get(message.id)}
    </>
  )}
/>;
```

`renderBody` replaces content inside the bubble. `renderMeta` receives the default time. `renderMessage` replaces the complete message inside a stable keyed row. A custom row owns its semantics and accessible status.

The ref points to the scrollable log. It follows incoming messages within 48 CSS pixels of the bottom and scrolls to the latest outgoing message. Set a unique accessible label when rendering multiple logs.
