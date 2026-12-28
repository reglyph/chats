import type { DialogActions } from '../types/actions.js';
import type { Dialog } from '../conversations/Dialog.js';

export async function poll(actions: DialogActions, dialog: Dialog | undefined) {
  if (!dialog || dialog.after === undefined || dialog.polling) return;

  dialog.polling = true;

  try {
    const page = await actions.adapter.changes({
      ...dialog.context,
      after: dialog.after,
    });

    if (dialog.abort.signal.aborted) return;

    const rows = actions.merge(dialog, page.items);
    const previous = dialog.readableSeq;

    dialog.advanceCursor(page);

    // The final event may already be visible from a partial history check.
    if (
      previous !== dialog.readableSeq ||
      rows !== dialog.state.rows ||
      dialog.state.updateError
    )
      actions.update(dialog, { rows, updateError: undefined });
  } catch (cause) {
    actions.failed(dialog, cause, (updateError) =>
      actions.update(dialog, { updateError }),
    );
  } finally {
    dialog.polling = false;
  }
}
