import * as React from 'react';
import { chatInput } from './chat-input/chat-input.js';
import { SendButton } from './SendButton.js';
import type { ChatInputProps, SendButtonRenderProps } from './types/common.js';

export const ChatInput = React.forwardRef<HTMLTextAreaElement, ChatInputProps>(
  (
    {
      value,
      onValueChange,
      onSend,
      error,
      sendLabel = 'Send',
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
    React.useImperativeHandle(ref, () => field.current!, []);

    const canSend = !disabled && !readOnly && value.trim().length > 0;

    function send() {
      if (!canSend || composing.current) return;
      field.current?.focus({ preventScroll: true });
      onSend({ text: value });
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
      <div className={chatInput()}>
        <textarea
          rows={value.split('\n', 5).length}
          aria-label="Message"
          placeholder="Type a message…"
          {...rest}
          ref={field}
          className={chatInput('field', className)}
          value={value}
          disabled={disabled}
          readOnly={readOnly}
          aria-invalid={error ? true : invalid}
          aria-describedby={
            error
              ? [describedBy, errorId].filter(Boolean).join(' ')
              : describedBy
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
        <SendButton buttonProps={buttonProps} render={renderSendButton} />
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
