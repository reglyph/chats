import type { DraftFile } from './DraftFile.js';
import { validateFile, uploadError, type Upload } from './validateFile.js';
import type { DialogActions } from '../types/actions.js';
import type { Dialog } from '../conversations/Dialog.js';

export async function uploadFile(
  actions: DialogActions,
  dialog: Dialog,
  item: DraftFile,
  file: File,
  upload: Upload,
) {
  if (dialog.abort.signal.aborted || !dialog.files.includes(item)) return;

  const { name } = file;
  const error = validateFile(file, dialog.state.filePolicy!);

  if (error) {
    item.clear();
    item.draft = { state: 'failed', name, error, retryable: false };
    actions.updateFiles(dialog);

    return;
  }

  const { signal, previewUrl } = item.start(file);

  item.draft = { state: 'uploading', name, previewUrl };
  actions.updateFiles(dialog);

  if (signal.aborted) return;

  try {
    const result = await upload(file, {
      dialogId: dialog.state.dialogId,
      signal,
    });

    if (signal.aborted) return;

    item.draft = { state: 'ready', file: item.ready(result) };
    actions.updateFiles(dialog);
  } catch (cause) {
    if (signal.aborted) return;

    actions.failed(dialog, cause, (failure) => {
      const retryable = failure.scope === 'operation' && failure.retryable;

      if (retryable) item.retry = file;
      else item.clear();

      item.draft = {
        state: 'failed',
        name,
        retryable,
        error: uploadError(failure),
        previewUrl: retryable ? previewUrl : undefined,
      };
      actions.updateFiles(dialog);
    });
  }
}
