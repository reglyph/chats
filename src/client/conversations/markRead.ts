import type { RemoteMessage } from '../../types/index.js';
import type { DialogActions } from '../types/actions.js';
import type { Dialog } from '../conversations/Dialog.js';
import type { Row } from '../types/row.js';

export function lastIncoming(rows: Row[]) {
  for (let i = rows.length - 1; i >= 0; i--) {
    const { message, remote } = rows[i];

    if (message.type === 'incoming' && !message.unavailable) return remote;
  }

  return undefined;
}

export async function markRead(
  actions: DialogActions,
  dialog: Dialog | undefined,
) {
  if (!dialog) return;

  // Both sends and history checks can jump over incoming events.
  const last = lastIncoming(dialog.state.rows);

  if (!last || last.seq <= dialog.readSeq || last.seq > dialog.readableSeq)
    return;
  if (dialog.reading) {
    dialog.pendingRead = last;

    return;
  }

  dialog.reading = true;

  try {
    let target: RemoteMessage | undefined = last;
    let attempted = dialog.readSeq;

    while (target && target.seq > attempted && !dialog.revoked.has(target.id)) {
      const { id, seq } = target;

      attempted = seq;
      dialog.pendingRead = undefined;

      try {
        await actions.adapter.read?.({ ...dialog.context, messageId: id });

        if (dialog.abort.signal.aborted) return;

        dialog.readSeq = seq;
      } catch (cause) {
        actions.failed(dialog, cause, (error) =>
          actions.update(dialog, { readError: { ...error, messageId: id } }),
        );

        if (dialog.abort.signal.aborted || dialog.state.readError) return;
      }

      // Only a later visibility notification can advance the queued target.
      target = dialog.pendingRead;
    }

    actions.update(dialog, { readError: undefined });
  } finally {
    dialog.pendingRead = undefined;
    dialog.reading = false;
  }
}
