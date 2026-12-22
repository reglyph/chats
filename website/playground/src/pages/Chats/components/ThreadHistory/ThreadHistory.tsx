import { memo } from 'react';
import { MessageList, MessageTime } from '@reglyph/chats';
import { type Contact, type Entry } from '../../data/chatsData';
import { type InboxLayout } from '../../../../features/editor/lib/parseChats';
import { type Config } from '../../config/appearance';
import { Receipt } from '../Receipt/Receipt';
import { Forwarded } from '../Forwarded/Forwarded';

export const ThreadHistory = memo(function ThreadHistory({
  messages,
  config,
  layout,
}: {
  messages: Contact['messages'];
  config: Config;
  layout: InboxLayout;
}) {
  const props = layout.list({
    messages,
    renderMessage: ({ message, defaultNode }) => {
      const parts = (message as Entry).forwarded;
      return parts ? <Forwarded parts={parts} /> : defaultNode;
    },
    renderMeta: ({ message, defaultNode }) => {
      if (message.type !== 'outgoing')
        return config.timestamps ? defaultNode : null;
      if (!config.timestamps && !config.receipts) return null;
      return (
        <>
          {config.timestamps && <MessageTime dateTime={message.createdAt} />}
          {config.receipts && <Receipt seen={message.delivery === 'seen'} />}
        </>
      );
    },
  });
  return <MessageList {...props} />;
});
