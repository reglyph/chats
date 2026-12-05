# ChatHeader

Pass a name or your own heading element at the appropriate document level. The optional avatar, subtitle and actions accept React nodes. Native attributes and the ref go to the header.

```tsx
import { Avatar, ChatHeader } from '@reglyph/chats';

<ChatHeader
  avatar={<Avatar decorative name="Alex" />}
  heading="Alex"
  subtitle="Support"
  actions={
    <button type="button" onClick={closeChat}>
      Close
    </button>
  }
/>;
```
