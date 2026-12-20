import * as React from 'react';
import { chatContainer } from '../ChatContainer/chat-container/chat-container.js';
import { chatSidebar } from '../ChatSidebar/chat-sidebar/chat-sidebar.js';
import { chatInput } from './chat-input/chat-input.js';
import { isImageFile } from '../Message/file.js';
import type { DraftAttachment, FilePolicy } from '../Message/index.js';
import type {
  ChatInputProps,
  ChatInputLabels,
  SendPayload,
} from './types/common.js';

const defaults: FilePolicy = {
  accept: ['*/*'],
  maxFiles: 10,
  maxBytes: 10 * 1024 * 1024,
};

function visible(target: HTMLElement) {
  if (target.closest('[hidden], [inert]')) return false;
  if (target.checkVisibility)
    return target.checkVisibility({ visibilityProperty: true });
  for (let node: HTMLElement | null = target; node; node = node.parentElement) {
    const style = getComputedStyle(node);
    if (style.display === 'none' || style.visibility === 'hidden') return false;
  }
  return true;
}

// Only an unambiguous active composer may receive a drop outside its own field.
function dropTarget(panel: HTMLElement) {
  let active: HTMLElement | undefined;
  for (const candidate of panel.querySelectorAll<HTMLElement>(
    '[data-rg-drop-target]',
  )) {
    if (
      candidate.closest('.' + chatContainer()) !== panel ||
      !visible(candidate)
    )
      continue;
    if (active) return;
    active = candidate;
  }
  return active;
}

function accepted(file: File, { accept, maxBytes }: FilePolicy) {
  return (
    file.size > 0 &&
    file.size <= maxBytes &&
    accept.some((value) => {
      const rule = value.toLowerCase();
      if (rule.startsWith('.')) return file.name.toLowerCase().endsWith(rule);
      return (
        rule === '*/*' ||
        rule === file.type ||
        (rule.endsWith('/*') && file.type.startsWith(rule.slice(0, -1)))
      );
    })
  );
}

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
  const [dragging, setDragging] = React.useState(false);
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
  const drafts = !enabled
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
  const ids: string[] = [];
  for (const draft of drafts)
    if (draft.state === 'ready') ids.push(draft.file.id);
  const maximum = policy?.maxFiles;
  const overLimit = maximum !== undefined && drafts.length > maximum;
  const ready =
    !overLimit &&
    ids.length === drafts.length &&
    new Set(ids).size === ids.length;
  const payload: Partial<SendPayload> = !drafts.length
    ? {}
    : builtIn
      ? { files: [...local] }
      : attachments
        ? { attachmentIds: ids }
        : { attachmentId: ids[0] };

  if (!builtIn && local.length) setLocal([]);
  if ((!picker || locked) && dragging) setDragging(false);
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

  function drop(event: DragEvent) {
    setDragging(false);
    if (event.defaultPrevented || !event.dataTransfer?.files.length) return;
    event.preventDefault();
    select(Array.from(event.dataTransfer.files));
  }

  const receive = React.useRef(drop);
  const allowDrop = !!picker && !locked;
  React.useEffect(() => {
    receive.current = drop;
  });

  // Let React run the host's field handlers before handling files in the composer.
  React.useEffect(() => {
    const input = root.current;
    if (!input || !allowDrop) return;
    const panel = '.' + chatContainer();
    const container = input.closest<HTMLElement>(panel) ?? input;
    const accepts = (event: DragEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return false;
      if (input.contains(target)) return visible(input);
      return (
        target.closest(panel) === container &&
        !target.closest('.' + chatInput()) &&
        !target.closest('.' + chatSidebar()) &&
        dropTarget(container) === input
      );
    };
    const over = (event: DragEvent) => {
      if (
        event.defaultPrevented ||
        !event.dataTransfer?.types.includes('Files')
      )
        return;
      if (!accepts(event)) {
        setDragging(false);
        return;
      }
      event.preventDefault();
      event.dataTransfer.dropEffect = 'copy';
      setDragging(true);
    };
    const leave = (event: DragEvent) => {
      if (!container.contains(event.relatedTarget as Node | null))
        setDragging(false);
    };
    const onDrop = (event: DragEvent) => {
      if (input.contains(event.target as Node)) return;
      if (accepts(event)) receive.current(event);
      else setDragging(false);
    };
    container.addEventListener('dragover', over);
    container.addEventListener('dragleave', leave);
    container.addEventListener('drop', onDrop);
    return () => {
      container.removeEventListener('dragover', over);
      container.removeEventListener('dragleave', leave);
      container.removeEventListener('drop', onDrop);
    };
  }, [root, allowDrop]);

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
        setLocal((current) => (current === local ? [] : current));
      setError('');
    },
  };
}
