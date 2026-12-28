import * as React from 'react';
import { Loader } from '../../../Loader/index.js';
import { messageList } from '../../message-list/message-list.js';
import type { MessageListProps } from '../../types/common.js';
import type { Renderers } from '../../types/renderers.js';

interface HeaderProps extends Pick<
  MessageListProps,
  | 'loading'
  | 'error'
  | 'onRetryLoad'
  | 'hasOlder'
  | 'loadingOlder'
  | 'olderError'
  | 'onLoadOlder'
  | 'renderState'
> {
  empty: boolean;
  jumpToStart?: () => void;
  viewport: React.RefObject<HTMLDivElement | null>;
  labels: Renderers['labels'];
}

function headerState({
  loading,
  error,
  onRetryLoad,
  empty,
  hasOlder,
  loadingOlder,
  olderError,
  onLoadOlder,
  labels,
  viewport,
}: HeaderProps) {
  if (loading)
    return {
      state: 'loading',
      defaultNode: <Loader label={labels.loading} />,
    } as const;
  if (error)
    return {
      state: 'error',
      defaultNode: (
        <>
          <span role="alert">{error}</span>
          {onRetryLoad && (
            <button
              type="button"
              onClick={() => {
                viewport.current?.focus({ preventScroll: true });
                onRetryLoad();
              }}
            >
              {labels.retry}
            </button>
          )}
        </>
      ),
    } as const;
  if (empty) return { state: 'empty', defaultNode: labels.empty } as const;
  if (hasOlder)
    return {
      state: 'older',
      defaultNode: loadingOlder ? (
        <Loader compact label={labels.loadingOlder} />
      ) : (
        <>
          {olderError && <span role="alert">{olderError}</span>}
          {onLoadOlder && (
            <button type="button" data-rg-older="" onClick={onLoadOlder}>
              {olderError ? labels.retry : labels.older}
            </button>
          )}
        </>
      ),
    } as const;

  return undefined;
}

export function HistoryHeader(props: HeaderProps) {
  const { labels, jumpToStart, renderState } = props;
  const status = headerState(props);

  if (status)
    return (
      <div className={messageList('state')}>
        {renderState ? renderState(status) : status.defaultNode}
      </div>
    );
  if (!jumpToStart) return null;

  return (
    <div className={messageList('start')}>
      <button
        type="button"
        aria-label={labels.jumpToStart}
        title={labels.jumpToStart}
        onClick={jumpToStart}
      >
        <span aria-hidden="true">↑</span>
      </button>
    </div>
  );
}
