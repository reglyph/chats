import * as React from 'react';
import { InboxSearch } from '../../shared/focus/index.js';
import { dialogActions } from '../../shared/navigation/inbox.js';
import { ScrollOverlay } from '../../shared/scroll/components/ScrollOverlay/ScrollOverlay.js';
import { DialogCard } from '../DialogCard/index.js';
import { Loader } from '../Loader/index.js';
import { dialogList } from './dialog-list/dialog-list.js';
import type { DialogListLabels, DialogListProps } from './types/common.js';

const defaults: DialogListLabels = {
  empty: 'No conversations',
  noMatches: 'No matches',
  loading: 'Loading conversations',
  retry: 'Retry',
};

function moveFocus(event: React.KeyboardEvent<HTMLUListElement>) {
  const { key, altKey, ctrlKey, metaKey, shiftKey } = event;

  if (altKey || ctrlKey || metaKey || shiftKey) return;
  if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(key)) return;

  const actions = dialogActions(event.currentTarget);
  const index = actions.indexOf(event.target as HTMLElement);

  if (index < 0) return;

  const next = {
    ArrowDown: index + 1,
    ArrowUp: index - 1,
    Home: 0,
    End: actions.length - 1,
  }[key];

  if (next === undefined) return;

  event.preventDefault();
  actions[next]?.focus();
}

type RowProps = Pick<
  DialogListProps,
  'onSelect' | 'renderCard' | 'formatTime' | 'formatUnread'
> & {
  item: DialogListProps['items'][number];
  active: boolean;
  tabIndex?: number;
};

const DialogRow = React.memo(function DialogRow({
  renderCard,
  ...cardProps
}: RowProps) {
  const { item, active, onSelect } = cardProps;
  const defaultNode = <DialogCard {...cardProps} />;

  return (
    <li data-dialog-id={item.id}>
      {renderCard
        ? renderCard({
            item,
            active,
            onSelect: () => onSelect(item.id),
            cardProps,
            defaultNode,
          })
        : defaultNode}
    </li>
  );
});

const List = React.forwardRef<HTMLUListElement, DialogListProps>(
  (
    {
      items,
      withScrollbar,
      activeId,
      onSelect,
      filtered,
      loading,
      error,
      onRetry,
      labels: overrides,
      formatTime,
      formatUnread,
      renderCard,
      renderState,
      className,
      onKeyDown,
      ...rest
    },
    ref,
  ) => {
    const labels = { ...defaults, ...overrides };
    const search = React.useContext(InboxSearch)?.node;

    function state() {
      if (error) {
        return {
          state: 'error',
          defaultNode: (
            <>
              <span role="alert">{error}</span>
              {onRetry && (
                <button type="button" onClick={onRetry}>
                  {labels.retry}
                </button>
              )}
            </>
          ),
        } as const;
      }
      if (items.length) return;
      if (loading) {
        return {
          state: 'loading',
          defaultNode: <Loader label={labels.loading} />,
        } as const;
      }

      const state = filtered ? 'noMatches' : 'empty';

      return {
        state,
        defaultNode: <span role="status">{labels[state]}</span>,
      } as const;
    }

    const status = state();

    return (
      <ul
        role="list"
        tabIndex={search ? -1 : undefined}
        aria-label={rest['aria-labelledby'] ? undefined : 'Conversations'}
        {...rest}
        ref={ref}
        className={dialogList(null, className)}
        onKeyDown={(event) => {
          onKeyDown?.(event);

          if (!event.defaultPrevented) moveFocus(event);
        }}
      >
        <ScrollOverlay as="li" enabled={withScrollbar} sidebar={!!search} />
        {status && (
          <li className={dialogList('state')}>
            {renderState ? renderState(status) : status.defaultNode}
          </li>
        )}
        {items.map((item) => (
          <DialogRow
            key={item.id}
            item={item}
            active={item.id === activeId}
            tabIndex={search ? -1 : undefined}
            onSelect={onSelect}
            formatTime={formatTime}
            formatUnread={formatUnread}
            renderCard={renderCard}
          />
        ))}
      </ul>
    );
  },
);

export const DialogList = React.memo(List);
DialogList.displayName = 'DialogList';
