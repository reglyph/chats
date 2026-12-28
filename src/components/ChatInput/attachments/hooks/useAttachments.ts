import * as React from 'react';
import { visible } from '../../../../shared/focus/utils/visible.js';
import { pickerDisabled, useFileDrop } from './useFileDrop.js';
import { defaults } from '../constants/filePolicy.js';
import { localDrafts, selection, validPolicy } from '../utils/selection.js';
import { useCallbackRef } from '../../hooks/useCallbackRef.js';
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
  const canPick = enabled && !!(multiple || onFileSelect);
  const picker = React.useMemo(() => {
    if (!canPick || !policy || !validPolicy(policy)) return;

    return !multiple && policy.maxFiles ? { ...policy, maxFiles: 1 } : policy;
  }, [canPick, multiple, policy]);

  const { drafts, ids, failure } = React.useMemo(() => {
    const items = !enabled
      ? []
      : builtIn
        ? localDrafts(local, policy ?? defaults, labels)
        : (attachments ?? (attachment ? [attachment] : []));

    return selection(items, labels.duplicateFile);
  }, [enabled, builtIn, local, policy, labels, attachments, attachment]);
  const maximum = policy?.maxFiles;
  const overLimit = maximum !== undefined && drafts.length > maximum;

  function payload(): Partial<SendPayload> {
    if (!drafts.length) return {};
    if (builtIn) return { files: [...local] };

    return attachments ? { attachmentIds: [...ids] } : { attachmentId: ids[0] };
  }

  if (!builtIn && local.length) setLocal([]);

  if (!picker && error) setError('');

  const select = useCallbackRef((files: File[]) => {
    if (
      !picker ||
      locked ||
      !files.length ||
      !root.current ||
      pickerDisabled(root.current)
    )
      return;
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
  });

  const remove = useCallbackRef((index: number) => {
    setError('');

    if (builtIn) setLocal((previous) => previous.filter((_, i) => i !== index));
    else onRemoveAttachment?.(index);
  });

  const { dragging, drop } = useFileDrop(root, !!picker && !locked, select);

  return {
    picker,
    drafts,
    failure,
    payload,
    local: builtIn ? local : undefined,
    ready: !overLimit && ids.length === drafts.length,
    multiple,
    select,
    dragging: !!picker && !locked && dragging,
    error: overLimit ? labels.tooManyFiles(maximum) : picker && error,
    drop(event: React.DragEvent<HTMLDivElement>) {
      if (!picker || locked || !visible(event.currentTarget)) return;

      drop(event.nativeEvent);
    },
    paste(event: React.ClipboardEvent<HTMLDivElement>) {
      if (
        !picker ||
        locked ||
        pickerDisabled(event.currentTarget) ||
        event.defaultPrevented ||
        !event.clipboardData.files?.length
      )
        return;

      event.preventDefault();
      select(Array.from(event.clipboardData.files));
    },
    remove: builtIn || onRemoveAttachment ? remove : undefined,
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
