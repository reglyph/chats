import { isImageFile } from '../../../../shared/attachments/utils/file.js';
import type { DraftAttachment, FilePolicy } from '../../../../types/index.js';
import type { ChatInputLabels } from '../../types/common.js';
import { accepted } from './accepted.js';

export function validPolicy(policy: FilePolicy) {
  return (
    policy.accept.length > 0 &&
    policy.maxBytes > 0 &&
    (policy.maxFiles === undefined || policy.maxFiles > 0)
  );
}

export function localDrafts(
  files: File[],
  policy: FilePolicy,
  labels: Required<ChatInputLabels>,
): DraftAttachment[] {
  return files.map((file, index) => {
    const { name, size } = file;

    if (!validPolicy(policy) || !accepted(file, policy))
      return {
        state: 'failed',
        name,
        retryable: false,
        error: labels.invalidFile(file, policy),
      };

    return {
      state: 'ready',
      file: {
        id: String(index),
        name,
        size,
        kind: isImageFile(file) ? 'image' : 'file',
      },
    };
  });
}

export function selection(
  items: readonly DraftAttachment[],
  duplicateFile: string,
) {
  const seen = new Set<string>();
  const drafts = items.map((draft): DraftAttachment => {
    if (draft.state !== 'ready') return draft;
    if (seen.has(draft.file.id))
      return {
        state: 'failed',
        name: draft.file.name,
        error: duplicateFile,
        retryable: false,
      };

    seen.add(draft.file.id);

    return draft;
  });
  const failed = drafts.find((draft) => draft.state === 'failed');
  const failure = failed && { ...failed, index: drafts.indexOf(failed) };

  return { drafts, ids: [...seen], failure };
}
