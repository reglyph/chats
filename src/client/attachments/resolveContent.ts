import type { Quote } from '../../types/index.js';
import type { DownloadStatus, Row } from '../types/row.js';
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

    const downloads = new Map<string, DownloadStatus>();
    const resolved = current.map((file) => {
      const { url, status } = dialog.downloads.resolve(
        file,
        !!actions.adapter.download,
      );

      if (status) downloads.set(file.id, status);

      return file.url === url ? file : { ...file, url };
    });
    const download = downloads.get(resolved[0].id);

    // A poll or download in another row must not invalidate this album.
    // Keep any quote revocation already applied to next.
    if (
      download === next.download &&
      downloads.size === next.downloads?.size &&
      resolved.every(
        (file, i) =>
          file === current[i] &&
          downloads.get(file.id) === next.downloads?.get(file.id),
      )
    )
      return next;

    return {
      ...next,
      downloads,
      download,
      message: {
        ...next.message,
        ...(message.attachments
          ? { attachments: resolved }
          : { attachment: resolved[0] }),
      },
    };
  });
}
