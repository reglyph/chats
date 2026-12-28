import * as React from 'react';
import { useAttachments } from '../attachments/hooks/useAttachments.js';
import type { RootProps } from '../components/ComposerRoot/ComposerRoot.js';
import type { FieldProps } from '../components/ComposerField/ComposerField.js';
import { defaultLabels } from '../constants/labels.js';
import type { ChatInputProps } from '../types/common.js';
import { useCallbackRef } from './useCallbackRef.js';
import { useComposerKeyboard } from './useComposerKeyboard.js';
import { useFieldRef } from './useFieldRef.js';
import { useDraft } from './useDraft.js';
import { useFormReset } from './useFormReset.js';
import { useReplyDraft } from './useReplyDraft.js';
import { useSubmission } from './useSubmission.js';

export function useComposer(
  props: ChatInputProps,
  ref: React.ForwardedRef<HTMLTextAreaElement>,
) {
  const {
    autoFocus,
    value,
    defaultValue,
    onValueChange,
    onSend,
    error: hostError,
    labels: overrides,
    replyTo,
    onClearReply,
    withAttachments,
    filePolicy,
    attachment,
    attachments,
    onFileSelect,
    onFilesSelect,
    onRemoveAttachment,
    ...native
  } = props;

  const root = React.useRef<HTMLDivElement>(null);
  const field = useFieldRef(ref, autoFocus);
  // Suspense temporarily detaches the field ref while keeping the draft alive.
  const mounted = React.useRef(true);

  React.useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;
    };
  }, []);
  const labels = React.useMemo(
    () => ({ ...defaultLabels, ...overrides }),
    [overrides],
  );
  const draft = useDraft({ ...native, value, defaultValue, onValueChange });
  const { submission, pending, submit, clearFailure } = useSubmission(onSend);
  const locked = Boolean(native.disabled || draft.readOnly || pending);

  const controlled = 'replyTo' in props;
  const reply = useReplyDraft(field, {
    controlled,
    hidden: native.hidden,
    keyboard: !native.disabled && (native.tabIndex ?? 0) >= 0,
    locked,
  });
  const quote = controlled ? replyTo : reply.quote;
  const remove = useCallbackRef(() => {
    if (!controlled) reply.clear();

    onClearReply?.();
  });
  const files = useAttachments(
    {
      withAttachments,
      filePolicy,
      attachment,
      attachments,
      onFileSelect,
      onFilesSelect,
      onRemoveAttachment,
    },
    labels,
    locked,
    root,
  );

  useFormReset(field, () => {
    if (pending) return;

    const reset = draft.captureReset();

    return () => {
      clearFailure();
      reset();
      files.sent();
      reply.clear();
    };
  });

  const hasFiles = files.drafts.length > 0;
  const canSend =
    !locked &&
    quote?.state !== 'unavailable' &&
    (hasFiles ? files.ready : draft.value.trim().length > 0);
  const { send, ...keyboard } = useComposerKeyboard(native, () => {
    if (!canSend) return;

    field.current?.focus({ preventScroll: true });
    const clear = draft.captureReset('');

    submit(
      {
        text: draft.value,
        ...(quote && { replyToId: quote.id }),
        ...files.payload(),
      },
      () => {
        if (!mounted.current) return;

        files.sent();
        reply.clear();
        clear();
      },
    );
  });

  const error =
    hostError ||
    files.error ||
    (submission === 'failed' && labels.sendFailed) ||
    (files.drafts.length > 1 && files.failure);

  const rootProps: Omit<RootProps, 'children'> = {
    root,
    field,
    labels,
    locked,
    hidden: native.hidden,
    disabled: native.disabled,
    pending,
    picker: !!files.picker,
    dragging: files.dragging,
    onPaste: files.paste,
    onDrop: files.drop,
  };
  const fieldProps: FieldProps = {
    ...native,
    'value': draft.value,
    'readOnly': draft.readOnly || pending,
    'aria-invalid': error || files.failure ? true : native['aria-invalid'],
    'hasHistory': reply.hasHistory,
    'hasReply': !!quote,
    hasFiles,
    'hasError': !!error,
    'dragging': files.dragging,
    ...keyboard,
    'onValueChange'(next: string) {
      clearFailure();
      draft.change(next);
    },
  };

  return {
    root: rootProps,
    field: fieldProps,
    reply: { quote, remove: controlled && !onClearReply ? undefined : remove },
    files,
    error,
    send,
    canSend,
  };
}
