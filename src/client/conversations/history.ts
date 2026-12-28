import type { DialogActions } from '../types/actions.js';
import type { Dialog } from '../conversations/Dialog.js';

export async function history(
  actions: DialogActions,
  dialog: Dialog | undefined,
  mode: 'initial' | 'older' | 'check',
) {
  if (!dialog || dialog.fetching) return;

  const older = mode === 'older';
  const first = mode === 'initial';

  if (first ? dialog.after !== undefined : dialog.after === undefined) return;
  if (older && !dialog.before) return;

  let finished!: () => void;

  dialog.fetching = new Promise((resolve) => {
    finished = resolve;
  });
  actions.update(
    dialog,
    first
      ? { loading: true, error: undefined }
      : older
        ? { loadingOlder: true, olderError: undefined }
        : { checking: true, checkError: undefined },
  );

  try {
    const page = await actions.adapter.history({
      ...dialog.context,
      limit: 30,
      before: older ? dialog.before! : undefined,
    });

    if (dialog.abort.signal.aborted) return;

    const rows = actions.merge(dialog, page.items);

    // A retry check or an older page must never skip unprocessed events.
    if (first) dialog.advanceCursor(page);
    if (first || older) dialog.before = page.before;

    actions.update(dialog, {
      rows,
      hasOlder: dialog.before !== null,
      loading: false,
      loadingOlder: false,
      checking: false,
    });
  } catch (cause) {
    actions.failed(dialog, cause, (error) =>
      actions.update(
        dialog,
        first
          ? { loading: false, error }
          : older
            ? { loadingOlder: false, olderError: error }
            : { checking: false, checkError: error },
      ),
    );
  } finally {
    dialog.fetching = undefined;
    finished();
  }
}
