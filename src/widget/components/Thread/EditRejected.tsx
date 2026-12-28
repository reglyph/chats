import { useContext, type RefObject } from 'react';
import type { ChatClient } from '../../../client/index.js';
import type { WidgetLabels } from '../../types/common.js';
import type { ThreadMessage } from './messages.js';
import { DraftBusy } from './DraftBusy.js';

interface Props {
  message: ThreadMessage;
  labels: Required<WidgetLabels>;
  client: ChatClient;
  editor: RefObject<HTMLTextAreaElement>;
}

export function EditRejected({ message, labels, client, editor }: Props) {
  const busy = useContext(DraftBusy);
  const rejected = message.rejectedPart;

  return (
    <button
      type="button"
      className="rg-widget-action"
      disabled={busy}
      onClick={() => {
        client.editRejected(message.id);
        editor.current?.focus();
      }}
    >
      {rejected === 'replyTo'
        ? labels.editWithoutQuote
        : rejected === 'attachment'
          ? labels.editWithoutFiles
          : labels.editMessage}
    </button>
  );
}
