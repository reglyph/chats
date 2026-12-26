import * as React from 'react';
import { visible } from '../../../../shared/focus/utils/visible.js';
import { useFileDrop } from './useFileDrop.js';
import { defaults } from '../constants/filePolicy.js';
import { accepted } from '../utils/accepted.js';
import { isImageFile } from '../../../../shared/attachments/utils/file.js';
import type { DraftAttachment } from '../../../../types/index.js';
import type {
  ChatInputProps,
  ChatInputLabels,
  SendPayload,
} from '../../types/common.js';

type Options = Pick<
  ChatInputProps,
  | 'withAttachments'
  | 'attachment'
  | 'attachments'
  | 'filePolicy'
  | 'onFileSelect'
  | 'onFilesSelect'
  | 'onRemoveAttachment'
>;

export function useAttachments(
  {
    withAttachments,
    filePolicy,
    attachment,
    attachments,
    onFileSelect,
    onFilesSelect,
    onRemoveAttachment,
  }: Options,
  labels: Required<ChatInputLabels>,
  locked: boolean,
  root: React.RefObject<HTMLDivElement | null>,
) {
  const [local, setLocal] = React.useState<File[]>([]);
  const [error, setError] = React.useState('');

  const enabled = withAttachments !== false;
  const builtIn =
    withAttachments &&
    !onFilesSelect &&
    !onFileSelect &&
    !attachment &&
    !attachments;
  const multiple = !!(builtIn || onFilesSelect);
  const policy = filePolicy ?? (withAttachments ? defaults : undefined);
  const picker =
    enabled &&
    (multiple || onFileSelect) &&
    policy?.accept.length &&
    policy.maxBytes > 0 &&
    (policy.maxFiles === undefined || policy.maxFiles > 0)
      ? !multiple && policy.maxFiles
        ? { ...policy, maxFiles: 1 }
        : policy
      : undefined;
  const selection = !enabled
    ? []
    : builtIn
      ? local.map((file, index): DraftAttachment => {
          const { name, size } = file;
          if (!picker || !accepted(file, picker))
            return {
              state: 'failed',
              name,
              retryable: false,
              error: labels.invalidFile(file, policy!),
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
        })
      : (attachments ?? (attachment ? [attachment] : []));
  const seen = new Set<string>();
  const drafts = selection.map((draft): DraftAttachment => {
    if (draft.state !== 'ready') return draft;
    if (seen.has(draft.file.id))
      return {
        state: 'failed',
        name: draft.file.name,
        error: labels.duplicateFile,
        retryable: false,
      };
    seen.add(draft.file.id);
    return draft;
  });
  const ids = [...seen];
  const maximum = policy?.maxFiles;
  const overLimit = maximum !== undefined && drafts.length > maximum;
  const ready = !overLimit && ids.length === drafts.length;
  const payload: Partial<SendPayload> = !drafts.length
    ? {}
    : builtIn
      ? { files: [...local] }
      : attachments
        ? { attachmentIds: ids }
        : { attachmentId: ids[0] };

  if (!builtIn && local.length) setLocal([]);

  if (!picker && error) setError('');

  function select(files: File[]) {
    if (!picker || locked || !files.length) return;
    if (!multiple && files.length > 1) {
      setError(labels.tooManyFiles(1));
      return;
    }
    if (
      multiple &&
      picker.maxFiles &&
      files.length + drafts.length > picker.maxFiles
    ) {
      setError(labels.tooManyFiles(picker.maxFiles));
      return;
    }
    setError('');
    if (onFilesSelect) return onFilesSelect(files);
    if (onFileSelect) return onFileSelect(files[0]);
    setLocal((previous) => [...previous, ...files]);
  }

  const { dragging, drop } = useFileDrop(root, !!picker && !locked, select);

  return {
    picker,
    drafts,
    payload,
    ready,
    multiple,
    select,
    dragging: !!picker && !locked && dragging,
    error: overLimit ? labels.tooManyFiles(maximum) : picker && error,
    drop(event: React.DragEvent<HTMLDivElement>) {
      if (!picker || locked || !visible(event.currentTarget)) return;
      drop(event.nativeEvent);
    },
    paste(event: React.ClipboardEvent) {
      if (
        !picker ||
        locked ||
        event.defaultPrevented ||
        !event.clipboardData.files?.length
      )
        return;
      event.preventDefault();
      select(Array.from(event.clipboardData.files));
    },
    remove:
      builtIn || onRemoveAttachment
        ? (index: number) => {
            setError('');
            if (builtIn)
              setLocal((previous) => previous.filter((_, i) => i !== index));
            else onRemoveAttachment?.(index);
          }
        : undefined,
    sent() {
      if (builtIn && local.length)
        setLocal((current) => {
          if (current === local) return [];
          const previous = new Set(local);
          return current.filter((file) => !previous.has(file));
        });
      setError('');
    },
  };
}
