import type * as React from 'react';
import { fieldFocus } from '../../../../shared/focus/index.js';
import { chatInput } from '../../chat-input/chat-input.js';
import { useComposerContext } from '../../contexts/ComposerContext.js';

export interface FieldProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  value: string;
  hasHistory: boolean;
  hasReply: boolean;
  hasFiles: boolean;
  hasError: boolean;
  dragging: boolean;
  onValueChange: (value: string) => void;
}

export function ComposerField({
  className,
  value,
  hasHistory,
  hasReply,
  hasFiles,
  hasError,
  dragging,
  onValueChange,
  onChange,
  'aria-describedby': describedBy,
  ...rest
}: FieldProps) {
  const { field, labels, locked, replyId, fileId, errorId } =
    useComposerContext();

  const placeholder =
    rest.placeholder ?? (hasFiles ? labels.caption : 'Type a message…');
  const showShortcut =
    hasHistory &&
    !locked &&
    !value &&
    !hasReply &&
    !hasFiles &&
    !hasError &&
    !dragging &&
    !rest['aria-keyshortcuts'] &&
    placeholder === 'Type a message…';

  return (
    <>
      <textarea
        rows={value.split('\n', 5).length}
        aria-keyshortcuts={hasHistory ? 'Alt+ArrowUp' : undefined}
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
        aria-describedby={
          [
            describedBy,
            hasReply && replyId,
            hasFiles && fileId,
            hasError && errorId,
          ]
            .filter(Boolean)
            .join(' ') || undefined
        }
        onChange={(event) => {
          onChange?.(event);

          if (!event.defaultPrevented && !locked)
            onValueChange(event.currentTarget.value);
        }}
      />
      {showShortcut && (
        <span aria-hidden="true" className={chatInput('shortcut')}>
          <kbd>Alt+↑</kbd>
        </span>
      )}
    </>
  );
}
