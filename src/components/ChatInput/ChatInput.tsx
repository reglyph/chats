import * as React from 'react';
import { formatFileSize as defaultSize } from '../Message/file.js';
import { chatInput } from './chat-input/chat-input.js';
import { AttachmentPreview, ReplyPreview } from './DraftPreview.js';
import { FilePicker } from './FilePicker.js';
import { defaultLabels } from './labels.js';
import { ActionButton } from './ActionButton.js';
import type { ChatInputProps, SendButtonRenderProps } from './types/common.js';

export const ChatInput = React.forwardRef<HTMLTextAreaElement, ChatInputProps>(
  (
    {
      value,
      onValueChange,
      onSend,
      error,
      sendLabel = 'Send',
      'labels': overrides,
      replyTo,
      onClearReply,
      attachment,
      onRetryUpload,
      onRemoveAttachment,
      trustedAttachmentOrigins,
      formatFileSize = defaultSize,
      filePolicy,
      onFileSelect,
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
    const field = React.useRef<HTMLTextAreaElement>(null);
    const sendButton = React.useRef<HTMLButtonElement>(null);
    const composing = React.useRef(false);
    const errorId = React.useId();
    const replyId = React.useId();
    const fileId = React.useId();
    React.useImperativeHandle(ref, () => field.current!, []);

    const labels = { ...defaultLabels, ...overrides };
    const locked = Boolean(disabled || readOnly);
    const picker =
      filePolicy &&
      filePolicy.accept.length > 0 &&
      filePolicy.maxBytes > 0 &&
      onFileSelect;
    const canSend =
      !locked &&
      replyTo?.state !== 'unavailable' &&
      (attachment ? attachment.state === 'ready' : value.trim().length > 0);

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
      onSend({
        text: value,
        ...(replyTo && { replyToId: replyTo.id }),
        ...(attachment?.state === 'ready' && {
          attachmentId: attachment.file.id,
        }),
      });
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
        if (event.currentTarget.ownerDocument.activeElement === field.current) {
          event.preventDefault();
        }
      },
      'onClick': (event) => {
        if (!event.defaultPrevented && event.detail <= 1) send();
      },
    };

    return (
      <div
        hidden={rest.hidden}
        className={chatInput({ files: Boolean(picker) })}
      >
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
        {attachment && (
          <AttachmentPreview
            id={fileId}
            attachment={attachment}
            labels={labels}
            disabled={locked}
            onRetry={draftAction(onRetryUpload)}
            onRemove={draftAction(onRemoveAttachment)}
            trustedAttachmentOrigins={trustedAttachmentOrigins}
            formatFileSize={formatFileSize}
            render={renderAttachment}
          />
        )}
        {picker && (
          <FilePicker
            policy={filePolicy}
            onFileSelect={picker}
            label={attachment ? labels.replaceFile : labels.attachFile}
            limits={labels.fileLimits(filePolicy)}
            disabled={locked}
            render={renderAttachButton}
          />
        )}
        <textarea
          rows={value.split('\n', 5).length}
          {...rest}
          aria-label={
            rest['aria-label'] ??
            (rest['aria-labelledby'] ? undefined : 'Message')
          }
          placeholder={rest.placeholder ?? 'Type a message…'}
          ref={field}
          className={chatInput('field', className)}
          value={value}
          disabled={disabled}
          readOnly={readOnly}
          aria-invalid={error ? true : invalid}
          aria-describedby={
            [
              describedBy,
              replyTo && replyId,
              attachment && fileId,
              error && errorId,
            ]
              .filter(Boolean)
              .join(' ') || undefined
          }
          onChange={(event) => {
            onChange?.(event);
            if (!event.defaultPrevented && !disabled && !readOnly) {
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
