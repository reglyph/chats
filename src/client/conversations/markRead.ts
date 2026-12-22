import type { RemoteMessage } from '../../types/index.js';
import type { DialogActions } from '../types/actions.js';
import type { Dialog } from '../conversations/Dialog.js';

export async function markRead(
  actions: DialogActions,
  dialog: Dialog | undefined,
) {
  if (!dialog) return;
  // Both sends and history checks can jump over incoming events.
  const last = dialog.state.rows
    .slice()
    .reverse()
    .find(
      ({ message }) => message.type === 'incoming' && !message.unavailable,
    )?.remote;
  if (!last || last.seq <= dialog.readSeq || last.seq > dialog.readableSeq)
    return;
  if (dialog.reading) {
    dialog.pendingRead = last;
    return;
  }
  dialog.reading = true;
  try {
    let target: RemoteMessage | undefined = last;
    while (target && target.seq > dialog.readSeq) {
      dialog.pendingRead = undefined;
      await actions.adapter.read?.({ ...dialog.context, messageId: target.id });
      if (dialog.abort.signal.aborted) return;
      dialog.readSeq = target.seq;
      target = dialog.pendingRead;
    }
    actions.update(dialog, { readError: undefined });
  } catch (cause) {
    actions.failed(dialog, cause, (readError) =>
      actions.update(dialog, { readError }),
    );
  } finally {
    dialog.reading = false;
  }
}
