import * as React from 'react';
import { Composer, fieldFocus, useFieldEntry } from '../../shared/focus/index.js';
import { formatFileSize as defaultSize } from '../Message/file.js';
import { chatInput } from './chat-input/chat-input.js';
import { AttachmentPreview, ReplyPreview } from './DraftPreview.js';
import { FilePicker } from './FilePicker.js';
import { useAttachments } from './useAttachments.js';
import { defaultLabels } from './constants/labels.js';
import { ActionButton } from './ActionButton.js';
import type { ChatInputProps, SendButtonRenderProps } from './types/common.js';

export const ChatInput = React.forwardRef<HTMLTextAreaElement, ChatInputProps>(
  (
    {
      value,
      onValueChange,
      onSend,
      'error': hostError,
      sendLabel = 'Send',
      'labels': overrides,
      replyTo,
      onClearReply,
      withAttachments,
      attachment,
      attachments,
      onRetryUpload,
      onRemoveAttachment,
      trustedAttachmentOrigins,
      formatFileSize = defaultSize,
      filePolicy,
      onFileSelect,
      onFilesSelect,
      renderAttachButton,
      renderAttachment,
      renderReply,
      renderSendButton,
      className,
      disabled,
      readOnly,
      onChange,
      onKeyDown,
      onCompositionStart,
      onCompositionEnd,
      'aria-describedby': describedBy,
      'aria-invalid': invalid,
      ...rest
    },
    ref,
  ) => {
    const root = React.useRef<HTMLDivElement>(null);
    const field = React.useRef<HTMLTextAreaElement>(null);
    const composer = React.useContext(Composer);
    useFieldEntry(
      composer,
      field,
      !disabled && !rest.hidden && (rest.tabIndex ?? 0) >= 0,
    );
    const sendButton = React.useRef<HTMLButtonElement>(null);
    const composing = React.useRef(false);
    const errorId = React.useId();
    const replyId = React.useId();
    const fileId = React.useId();
    React.useImperativeHandle(ref, () => field.current!, []);

    const labels = { ...defaultLabels, ...overrides };
    const [submission, setSubmission] = React.useState<
      'idle' | 'pending' | 'failed'
    >('idle');
    const pending = submission === 'pending';
    const locked = Boolean(disabled || readOnly || pending);
    const files = useAttachments(
      {
        withAttachments,
        attachment,
        attachments,
        filePolicy,
        onFileSelect,
        onFilesSelect,
        onRemoveAttachment,
      },
      labels,
      locked,
      root,
    );
    const failure = files.drafts.find((draft) => draft.state === 'failed');
    function showFailure() {
      if (!failure) return;
      const tree = root.current?.getRootNode() as Document | ShadowRoot;
      const preview = tree?.getElementById?.(
        fileId + '-' + files.drafts.indexOf(failure),
      );
      preview?.parentElement?.scrollIntoView?.({
        block: 'nearest',
        inline: 'nearest',
      });
      preview?.focus({ preventScroll: true });
    }
    const error =
      hostError ||
      files.error ||
      (submission === 'failed' && labels.sendFailed) ||
      (files.drafts.length > 1 && failure && (
        <>
          <button
            type="button"
            className={chatInput('locate')}
            onClick={showFailure}
          >
            <bdi>{failure.name}</bdi>
          </button>{' '}
          · {failure.error}
        </>
      ));
    const canSend =
      !locked &&
      replyTo?.state !== 'unavailable' &&
      (files.drafts.length ? files.ready : value.trim().length > 0);

    function draftAction(action?: () => void) {
      if (!action) return;
      return () => {
        field.current?.focus({ preventScroll: true });
        action();
      };
    }

    function send() {
      if (!canSend || composing.current) return;
      field.current?.focus({ preventScroll: true });
      const accepted = onSend({
        text: value,
        ...(replyTo && { replyToId: replyTo.id }),
        ...files.payload,
      });
      if (
        accepted &&
        typeof accepted === 'object' &&
        typeof accepted.then === 'function'
      ) {
        setSubmission('pending');
        void accepted.then(
          (result) => {
            if (result !== false) files.sent();
            setSubmission('idle');
          },
          () => setSubmission('failed'),
        );
      } else {
        if (accepted !== false) files.sent();
        setSubmission('idle');
      }
    }

    function handleKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
      onKeyDown?.(event);
      if (event.defaultPrevented || event.key !== 'Enter' || event.shiftKey) {
        return;
      }

      // Some IMEs finish composition before dispatching the confirming Enter.
      if (
        composing.current ||
        event.nativeEvent.isComposing ||
        event.nativeEvent.keyCode === 229
      ) {
        return;
      }

      event.preventDefault();
      if (!event.repeat) send();
    }

    const buttonProps: SendButtonRenderProps['buttonProps'] = {
      'ref': sendButton,
      'type': 'button',
      'className': chatInput('send'),
      'aria-label': sendLabel,
      'disabled': !canSend,
      // A second pointer press can blur the field after the button is disabled.
      'onPointerDown': (event) => {
        const tree = event.currentTarget.getRootNode() as Document | ShadowRoot;
        if (tree.activeElement === field.current) {
          event.preventDefault();
        }
      },
      'onClick': (event) => {
        if (!event.defaultPrevented && event.detail <= 1) send();
      },
    };

    return (
      <div
        ref={root}
        hidden={rest.hidden}
        data-rg-drop-target={files.picker && !locked ? '' : undefined}
        aria-busy={pending || undefined}
        className={chatInput({ files: Boolean(files.picker), disabled })}
        onPaste={files.paste}
        onDrop={files.drop}
      >
        {files.dragging && (
          <div className={chatInput('drop')}>{labels.dropFiles}</div>
        )}
        {replyTo && (
          <ReplyPreview
            id={replyId}
            replyTo={replyTo}
            labels={labels}
            disabled={locked}
            onRemove={draftAction(onClearReply)}
            render={renderReply}
          />
        )}
        {files.drafts.length > 0 && (
          <div
            className={chatInput('tray', { multiple: files.drafts.length > 1 })}
            id={fileId}
          >
            {files.drafts.map((draft, index) => (
              <AttachmentPreview
                key={draft.state === 'ready' ? 'file-' + draft.file.id : index}
                id={fileId + '-' + index}
                attachment={draft}
                localFile={files.payload.files?.[index]}
                labels={labels}
                multiple={files.drafts.length > 1}
                disabled={locked}
                onRetry={draftAction(
                  onRetryUpload && (() => onRetryUpload(index)),
                )}
                onRemove={draftAction(
                  files.remove && (() => files.remove?.(index)),
                )}
                trustedAttachmentOrigins={trustedAttachmentOrigins}
                formatFileSize={formatFileSize}
                render={renderAttachment}
              />
            ))}
          </div>
        )}
        {files.picker && (
          <FilePicker
            policy={files.picker}
            multiple={files.multiple}
            onSelect={files.select}
            label={
              attachment && !files.multiple
                ? labels.replaceFile
                : labels.attachFile
            }
            limits={labels.fileLimits(files.picker)}
            disabled={locked}
            render={renderAttachButton}
          />
        )}
        <textarea
          rows={value.split('\n', 5).length}
          aria-keyshortcuts={composer ? 'Alt+ArrowUp' : undefined}
          {...rest}
          {...fieldFocus<HTMLTextAreaElement>(rest)}
          aria-label={
            rest['aria-label'] ??
            (rest['aria-labelledby'] ? undefined : 'Message')
          }
          placeholder={
            rest.placeholder ??
            (files.drafts.length ? labels.caption : 'Type a message…')
          }
          ref={field}
          className={chatInput('field', className)}
          value={value}
          disabled={disabled}
          readOnly={readOnly || pending}
          aria-invalid={error || failure ? true : invalid}
          aria-describedby={
            [
              describedBy,
              replyTo && replyId,
              files.drafts.length > 0 && fileId,
              error && errorId,
            ]
              .filter(Boolean)
              .join(' ') || undefined
          }
          onChange={(event) => {
            onChange?.(event);
            if (!event.defaultPrevented && !locked) {
              if (submission === 'failed') setSubmission('idle');
              onValueChange(event.currentTarget.value);
            }
          }}
          onKeyDown={handleKeyDown}
          onCompositionStart={(event) => {
            onCompositionStart?.(event);
            composing.current = true;
          }}
          onCompositionEnd={(event) => {
            onCompositionEnd?.(event);
            composing.current = false;
          }}
        />
        <ActionButton
          icon="send"
          buttonProps={buttonProps}
          render={renderSendButton}
        />
        {error && (
          <div className={chatInput('error')} id={errorId} role="alert">
            {error}
          </div>
        )}
      </div>
    );
  },
);

ChatInput.displayName = 'ChatInput';
