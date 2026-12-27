import { memo } from 'react';
import {
  MessageList,
  MessageTime,
  type MessageRenderProps,
} from '@reglyph/chats';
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
  function renderMeta({ message, defaultNode }: MessageRenderProps) {
    if (message.type !== 'outgoing')
      return config.timestamps ? defaultNode : null;
    if (!config.timestamps && !config.receipts) return null;
    return (
      <>
        {config.timestamps && <MessageTime dateTime={message.createdAt} />}
        {config.receipts && <Receipt seen={message.delivery === 'seen'} />}
      </>
    );
  }

  const props = layout.list({ messages, renderMessage, renderMeta });
  return <MessageList {...props} />;
});

function renderMessage({ message, defaultNode }: MessageRenderProps) {
  const parts = (message as Entry).forwarded;
  return parts ? <Forwarded parts={parts} /> : defaultNode;
}
