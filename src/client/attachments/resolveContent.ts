import type { Quote } from '../../types/index.js';
import type { Row } from '../types/row.js';
import { filesOf } from '../messages/content.js';
import type { DialogActions } from '../types/actions.js';
import type { Dialog } from '../conversations/Dialog.js';

export function resolveContent(
  actions: DialogActions,
  dialog: Dialog,
  rows: Row[],
) {
  const files = new Set<string>();
  for (const { remote } of rows) {
    if (remote?.unavailable) dialog.revoked.add(remote.id);
    if (remote?.replyTo?.state === 'unavailable')
      dialog.revoked.add(remote.replyTo.id);
  }
  for (const { remote, message } of rows) {
    if (!(remote && dialog.revoked.has(remote.id)))
      for (const file of filesOf(message)) files.add(file.id);
  }
  dialog.downloads.clear(files);
  return rows.map((row) => {
    const { message, remote } = row;
    if (remote && !remote.unavailable && dialog.revoked.has(remote.id)) {
      return {
        ...row,
        remote: {
          ...remote,
          unavailable: true,
          body: '',
          replyTo: undefined,
          attachment: undefined,
          attachments: undefined,
        },
        message: {
          ...message,
          unavailable: true,
          text: '',
          replyTo: undefined,
          attachment: undefined,
          attachments: undefined,
        },
      };
    }
    let next = row;
    const quote = message.replyTo;
    if (quote?.state === 'available' && dialog.revoked.has(quote.id)) {
      const replyTo: Quote = { id: quote.id, state: 'unavailable' };
      next = {
        ...row,
        message: { ...message, replyTo },
        remote: remote && { ...remote, replyTo },
      };
    }
    const current = filesOf(message);
    if (!current.length) return next;
    const downloads = new Map<string, 'loading' | 'retry'>();
    const resolved = current.map((file) => {
      const { url, status } = dialog.downloads.resolve(
        file,
        dialog.context,
        actions.adapter,
        () => actions.update(dialog, { rows: dialog.state.rows }),
        (error, handle) => actions.failed(dialog, error, handle),
      );
      if (status) downloads.set(file.id, status);
      return file.url === url ? file : { ...file, url };
    });
    return {
      ...next,
      downloads,
      download: downloads.get(resolved[0].id),
      message: {
        ...next.message,
        ...(message.attachments
          ? { attachments: resolved }
          : { attachment: resolved[0] }),
      },
    };
  });
}
