import * as React from 'react';
import { useLayout } from '../../shared/hooks/useLayout.js';
import { fieldFocus } from '../../shared/focus/index.js';
import { formatFileSize as defaultSize } from '../../shared/attachments/utils/file.js';
import { chatInput } from './chat-input/chat-input.js';
import { AttachmentPreview } from './attachments/components/AttachmentPreview/AttachmentPreview.js';
import { ReplyPreview } from './components/ReplyPreview/ReplyPreview.js';
import { useSubmission } from './hooks/useSubmission.js';
import { useReplyDraft } from './hooks/useReplyDraft.js';
import { useComposerKeyboard } from './hooks/useComposerKeyboard.js';
import { FilePicker } from './attachments/components/FilePicker/FilePicker.js';
import { useAttachments } from './attachments/hooks/useAttachments.js';
import { defaultLabels } from './constants/labels.js';
import { ActionButton } from './components/ActionButton/ActionButton.js';
import type {
  ChatInputProps,
  ChatInputComponent,
  SendButtonRenderProps,
} from './types/common.js';

export const ChatInput = React.forwardRef<HTMLTextAreaElement, ChatInputProps>(
  (props, ref) => {
    const {
      'value': controlledValue,
      defaultValue = '',
      onValueChange,
      onSend,
      'error': hostError,
      sendLabel = 'Send',
      'labels': overrides,
      'replyTo': controlledQuote,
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
      autoFocus = false,
      disabled,
      'readOnly': staticField,
      onChange,
      onKeyDown,
      onCompositionStart,
      onCompositionEnd,
      'aria-describedby': describedBy,
      'aria-invalid': invalid,
      ...rest
    } = props;
    const controlled = controlledValue !== undefined;
    const missingWriter =
      controlled && !staticField && !disabled && !onValueChange && !onChange;
    React.useEffect(() => {
      if (missingWriter)
        console.warn(
          'ChatInput received value without onValueChange or onChange. Use defaultValue for an editable draft or readOnly for a static field.',
        );
    }, [missingWriter]);
    const readOnly = staticField || missingWriter;
    const [draft, setDraft] = React.useState(controlled ? '' : defaultValue);
    if (controlled && draft) setDraft('');
    const revision = React.useRef(0);
    useLayout(() => {
      revision.current++;
    }, [controlled]);
    const value = controlledValue ?? draft;
    const root = React.useRef<HTMLDivElement>(null);
    const field = React.useRef<HTMLTextAreaElement>(null);
    const sendButton = React.useRef<HTMLButtonElement>(null);
    const errorId = React.useId();
    const replyId = React.useId();
    const fileId = React.useId();
    React.useImperativeHandle(ref, () => field.current!, []);

    // A conversation can reopen with its draft and textarea still mounted.
    useLayout(() => {
      const node = field.current;
      if (
        !autoFocus ||
        !node ||
        node.disabled ||
        node.readOnly ||
        node.closest('[hidden], [inert]') ||
        node.matches(':focus')
      )
        return;
      node.dataset.rgAutofocus = '';
      node.focus({ preventScroll: true });
      if (!node.matches(':focus')) delete node.dataset.rgAutofocus;
    }, [autoFocus]);

    const labels = { ...defaultLabels, ...overrides };
    const { submission, pending, submit, clearFailure } = useSubmission(onSend);
    const locked = Boolean(disabled || readOnly || pending);
    const controlsReply = 'replyTo' in props;
    const reply = useReplyDraft(field, {
      controlled: controlsReply,
      hidden: rest.hidden,
      keyboard: !disabled && (rest.tabIndex ?? 0) >= 0,
      locked,
    });
    const replyTo = controlsReply ? controlledQuote : reply.quote;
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
    React.useEffect(() => {
      const node = field.current;
      const form = node?.form;
      if (!node || !form) return;
      const reset = (event: Event) => {
        // React delegates onReset to the root. A microtask can run between
        // native listeners, before the host has had a chance to cancel reset.
        const initialRevision = revision.current;
        setTimeout(() => {
          if (
            field.current !== node ||
            node.form !== form ||
            event.defaultPrevented ||
            pending
          )
            return;
          clearFailure();
          // A host can start the next draft synchronously after form.reset().
          if (!controlled && revision.current === initialRevision) {
            setDraft(defaultValue);
            if (value !== defaultValue) onValueChange?.(defaultValue);
          }
          files.sent();
          reply.clear();
        });
      };
      form.addEventListener('reset', reset);
      return () => form.removeEventListener('reset', reset);
    });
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

    const composing = React.useRef(false);
    function send() {
      if (!canSend || composing.current) return;
      field.current?.focus({ preventScroll: true });
      const sentAt = revision.current;
      submit(
        {
          text: value,
          ...(replyTo && { replyToId: replyTo.id }),
          ...files.payload,
        },
        () => {
          if (!field.current) return;
          files.sent();
          reply.clear();
          if (!controlled && value && revision.current === sentAt) {
            setDraft('');
            onValueChange?.('');
          }
        },
      );
    }

    const handleKeyDown = useComposerKeyboard(onKeyDown, send, composing);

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

    const placeholder =
      rest.placeholder ??
      (files.drafts.length ? labels.caption : 'Type a message…');
    const showShortcut =
      reply.hasHistory &&
      !locked &&
      !value &&
      !replyTo &&
      !files.drafts.length &&
      !error &&
      !files.dragging &&
      !rest['aria-keyshortcuts'] &&
      placeholder === 'Type a message…';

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
            onRemove={draftAction(
              controlsReply
                ? onClearReply
                : () => {
                    reply.clear();
                    onClearReply?.();
                  },
            )}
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
                key={
                  draft.state === 'ready'
                    ? 'file-' + draft.file.id + '-' + index
                    : index
                }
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
          aria-keyshortcuts={reply.hasHistory ? 'Alt+ArrowUp' : undefined}
          {...rest}
          {...fieldFocus<HTMLTextAreaElement>(rest)}
          aria-label={
            rest['aria-label'] ??
            (rest['aria-labelledby'] ? undefined : 'Message')
          }
          placeholder={placeholder}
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
              clearFailure();
              const next = event.currentTarget.value;
              if (!controlled) {
                revision.current++;
                setDraft(next);
              }
              onValueChange?.(next);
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
        {showShortcut && (
          <span aria-hidden="true" className={chatInput('shortcut')}>
            <kbd>Alt+↑</kbd>
          </span>
        )}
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
) as ChatInputComponent;

ChatInput.displayName = 'ChatInput';
