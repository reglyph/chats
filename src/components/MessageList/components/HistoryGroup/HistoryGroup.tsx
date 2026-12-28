import * as React from 'react';
import { messageList } from '../../message-list/message-list.js';
import { Separator } from '../../../Separator/index.js';
import { MessageGroup } from '../../../MessageGroup/index.js';
import { Avatar } from '../../../Avatar/index.js';
import type { ChatMessage, MessageListProps } from '../../types/common.js';
import type { Group } from '../../lib/groupMessages.js';
import type { Renderers } from '../../types/renderers.js';
import { HistoryRow } from '../HistoryRow/HistoryRow.js';

interface GroupProps {
  group: Group;
  options: Renderers;
  day: React.ReactNode;
  animation: MessageListProps['messageAnimation'];
}

export const HistoryGroup = React.memo(function HistoryGroup({
  group,
  options,
  day,
  animation,
}: GroupProps) {
  const { rows } = group;
  const first = rows[0];
  const { author } = first;
  const avatar = author && (
    <Avatar decorative name={author.name} src={author.avatarUrl} size={28} />
  );

  function row(message: ChatMessage, index: number) {
    return (
      <div
        key={message.id}
        className={messageList('row')}
        data-message-id={message.id}
        data-animation={
          animation &&
          group.arrivals?.has(message.id) &&
          message.type !== 'system'
            ? animation
            : undefined
        }
        tabIndex={options.onOpenQuote ? -1 : undefined}
      >
        <HistoryRow message={message} first={index === 0} options={options} />
      </div>
    );
  }

  return (
    <div className={messageList('group')}>
      {day != null && <Separator>{day}</Separator>}
      {first.separatorBefore != null && (
        <Separator>{first.separatorBefore}</Separator>
      )}
      {first.type === 'system' ? (
        row(first, 0)
      ) : (
        <MessageGroup
          type={first.type}
          avatar={
            options.renderAvatar
              ? options.renderAvatar({ message: first, defaultNode: avatar })
              : avatar
          }
        >
          {rows.map(row)}
        </MessageGroup>
      )}
    </div>
  );
});
