import type { Row } from '../types/row.js';
import { filesOf } from './content.js';
import type { DialogActions } from '../types/actions.js';
import type { Dialog } from '../conversations/Dialog.js';

function rejectedResource(
  code: string,
  hasQuote: boolean,
  hasFiles: boolean,
): Row['rejectedPart'] {
  if (hasQuote) {
    if (['QUOTE_UNAVAILABLE', 'QUOTE_DELETED', 'QUOTE_REMOVED'].includes(code))
      return 'replyTo';
    // Unknown resource codes cannot tell us which part to discard.
    if (!hasFiles || code !== 'ATTACHMENT_UNAVAILABLE') return 'unknown';
  }

  return hasFiles ? 'attachment' : undefined;
}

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
      const rejectedPart =
        rejected && error.scope === 'resource'
          ? rejectedResource(error.code, !!replyTo, files.length > 0)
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
