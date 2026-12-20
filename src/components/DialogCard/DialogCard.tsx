import * as React from 'react';
import { useChatSettings } from '../ChatContainer/settings.js';
import { Avatar } from '../Avatar/index.js';
import { Status } from '../Status/index.js';
import { dialogCard } from './dialog-card/dialog-card.js';
import type { DialogCardProps } from './types/common.js';

const unreadLabel = (count: number) =>
  count === 1 ? '1 unread message' : `${count} unread messages`;

export const DialogCard = React.forwardRef<HTMLButtonElement, DialogCardProps>(
  (
    {
      item,
      active,
      onSelect,
      avatar = <Avatar decorative name={item.title} src={item.avatarUrl} />,
      status = item.status && <Status compact status={item.status} />,
      badge,
      receipt,
      error,
      formatTime,
      formatUnread = unreadLabel,
      onClick,
      className,
      ...rest
    },
    ref,
  ) => {
    const { id, title, preview, updatedAt, unreadCount } = item;
    const { clock } = useChatSettings();
    return (
      <button
        type="button"
        aria-current={active || undefined}
        {...rest}
        ref={ref}
        className={dialogCard({ active }, className)}
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented) onSelect?.(id);
        }}
      >
        {avatar != null ? (
          <span className={dialogCard('avatar')}>
            {avatar}{' '}
            {status != null && (
              <span className={dialogCard('status')}>{status}</span>
            )}
          </span>
        ) : (
          status
        )}{' '}
        <span className={dialogCard('details')}>
          <span className={dialogCard('line')}>
            <bdi className={dialogCard('title')}>{title}</bdi>{' '}
            {badge != null && (
              <span className={dialogCard('badge')}>{badge}</span>
            )}{' '}
            {updatedAt && (
              <time
                className={dialogCard('time')}
                dateTime={updatedAt}
                title={clock.tooltip(updatedAt)}
              >
                {(formatTime ?? clock.time)(updatedAt)}
              </time>
            )}
          </span>{' '}
          {(error || preview || unreadCount > 0 || receipt != null) && (
            <span className={dialogCard('line')}>
              <bdi className={dialogCard('preview', { error: Boolean(error) })}>
                {error || preview}
              </bdi>{' '}
              {unreadCount > 0 ? (
                <span
                  className={dialogCard('unread')}
                  role="img"
                  aria-label={formatUnread(unreadCount)}
                >
                  {unreadCount}
                </span>
              ) : !error && receipt != null ? (
                <span className={dialogCard('receipt')}>{receipt}</span>
              ) : null}
            </span>
          )}
        </span>
      </button>
    );
  },
);

DialogCard.displayName = 'DialogCard';
