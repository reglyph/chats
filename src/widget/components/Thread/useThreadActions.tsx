import { useMemo, type RefObject } from 'react';
import { Loader, type MessageListProps } from '../../../index.js';
import type { ChatClient, Conversation } from '../../../client/index.js';
import type { WidgetLabels } from '../../types/common.js';
import { useDownloadFocus } from '../../hooks/useDownloadFocus.js';
import { FileRequest } from './FileRequest.js';
import { focusPanel, focusQuote } from './focus.js';
import { EditRejected } from './EditRejected.js';
import type { ThreadMessage } from './messages.js';

export interface ActionProps {
  client: ChatClient;
  labels: Required<WidgetLabels>;
  rows: Conversation['rows'];
  connected: boolean;
  editor: RefObject<HTMLTextAreaElement>;
  list: RefObject<HTMLDivElement>;
}

export function useThreadActions({
  client,
  labels,
  rows,
  connected,
  editor,
  list,
}: ActionProps) {
  const focusDownload = useDownloadFocus(rows);

  return useMemo(
    () =>
      ({
        onReply(id) {
          client.setReply(id);
          editor.current?.focus();
        },
        onOpenQuote: (id) => focusQuote(client, list, id),
        onRetry(id) {
          focusPanel(list.current);
          client.retry(id);
        },
        renderAttachment({ message, attachment, defaultNode }) {
          const { downloads }: ThreadMessage = message;
          const status = downloads?.get(attachment.id);

          if (status === 'loading')
            return <Loader compact label={labels.loadingFile} />;
          if (!status) return defaultNode;

          return (
            <FileRequest
              client={client}
              file={attachment}
              focusDownload={focusDownload}
              preview={connected && status === 'preview'}
              label={
                status === 'retry' ? labels.retryDownload : labels.loadFile
              }
            />
          );
        },
        renderMeta({ message, defaultNode }) {
          const row: ThreadMessage = message;

          if (row.delivery !== 'failed' || !row.rejectedPart)
            return defaultNode;

          return (
            <>
              {defaultNode}
              <EditRejected
                message={row}
                labels={labels}
                client={client}
                editor={editor}
              />
            </>
          );
        },
      }) satisfies Partial<MessageListProps>,
    [client, labels, connected, editor, list, focusDownload],
  );
}
