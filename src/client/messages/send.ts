import type { Row } from '../types/row.js';
import { filesOf } from './content.js';
import type { DialogActions } from '../types/actions.js';
import type { Dialog } from '../conversations/Dialog.js';

export async function sendMessage(
  actions: DialogActions,
  dialog: Dialog,
  row: Row,
  viewer: string,
) {
  const safe = actions.adapter.idempotentSend;
  try {
    const request = row.request!;
    const record = await actions.adapter.send({
      ...dialog.context,
      ...request,
    });
    if (dialog.abort.signal.aborted) return;
    if (
      record.senderId !== viewer ||
      (record.clientId !== undefined && record.clientId !== request.clientId)
    )
      throw new Error('Unmatched confirmation');
    actions.update(dialog, {
      rows: actions.merge(dialog, [{ ...record, clientId: request.clientId }]),
    });
  } catch (cause) {
    actions.failed(dialog, cause, (error) => {
      // Idempotency makes a retry safe, but cannot prove a write failed.
      const rejected = error.rejected === true;
      // A preview or a revoked quote can change while this POST is pending.
      const current = dialog.state.rows.find(
        (item) => item.request === row.request,
      );
      if (!current) return;
      const { replyTo } = current.message;
      const files = filesOf(current.message);
      const resource = error.scope === 'resource';
      const rejectedPart =
        resource && replyTo && error.code === 'QUOTE_UNAVAILABLE'
          ? 'replyTo'
          : resource && files.length
            ? 'attachment'
            : undefined;
      if (rejectedPart === 'replyTo' && replyTo) dialog.revoked.add(replyTo.id);
      if (rejectedPart === 'attachment')
        files.forEach((file) => dialog.downloads.deny(file.id));
      actions.replace(dialog, current, {
        ...current,
        rejectedPart,
        message: {
          ...current.message,
          type: 'outgoing',
          delivery: rejected ? 'failed' : 'unknown',
          retryable: (safe || rejected) && error.retryable && !rejectedPart,
        },
      });
    });
  }
}
