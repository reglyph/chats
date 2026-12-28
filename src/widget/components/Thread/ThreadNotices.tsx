import { memo, type RefObject } from 'react';
import { Loader } from '../../../index.js';
import type { ChatClient, Conversation } from '../../../client/index.js';
import type { WidgetLabels } from '../../types/common.js';
import { focusPanel } from './focus.js';

interface Props extends Pick<
  Conversation,
  'checking' | 'checkError' | 'updateError' | 'readError'
> {
  client: ChatClient;
  labels: Required<WidgetLabels>;
  list: RefObject<HTMLDivElement>;
  atEnd: boolean;
}

export const ThreadNotices = memo(function ThreadNotices({
  client,
  labels,
  list,
  atEnd,
  checking,
  checkError,
  updateError,
  readError,
}: Props) {
  const failure = updateError || readError;

  return (
    <>
      {checking && <Loader compact label={labels.checking} />}
      {checkError && (
        <div role="alert" className="rg-widget-error">
          {labels.checkError}
        </div>
      )}
      {failure && (
        <div role="alert" className="rg-widget-error">
          {updateError ? labels.updateError : labels.readError}
          {failure.retryable && (
            <button
              type="button"
              className="rg-widget-action"
              disabled={!updateError && !atEnd}
              onClick={() => {
                focusPanel(list.current);
                void (updateError ? client.poll() : client.markRead());
              }}
            >
              {labels.retry}
            </button>
          )}
        </div>
      )}
    </>
  );
});
