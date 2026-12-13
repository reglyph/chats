import * as React from 'react';
import type { FilePolicy } from '../Message/index.js';
import { ActionButton } from './ActionButton.js';
import { chatInput } from './chat-input/chat-input.js';
import type {
  ChatInputButtonRenderProps,
  ChatInputProps,
} from './types/common.js';

interface FilePickerProps {
  policy: FilePolicy;
  label: string;
  limits: string;
  disabled: boolean;
  onFileSelect: (file: File) => void;
  render?: ChatInputProps['renderAttachButton'];
}

export function FilePicker({
  policy,
  label,
  limits,
  disabled,
  onFileSelect,
  render,
}: FilePickerProps) {
  const input = React.useRef<HTMLInputElement>(null);
  const button = React.useRef<HTMLButtonElement>(null);
  const limitsId = React.useId();
  const buttonProps: ChatInputButtonRenderProps['buttonProps'] = {
    'ref': button,
    'type': 'button',
    'className': chatInput('attach'),
    'aria-label': label,
    'aria-describedby': limitsId,
    'title': label,
    disabled,
    'onClick': (event) => {
      if (!event.defaultPrevented && !disabled) input.current?.click();
    },
  };
  return (
    <>
      <input
        ref={input}
        type="file"
        hidden
        disabled={disabled}
        accept={policy.accept.join(',')}
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          // Keep the host in control and allow selecting the same file again.
          event.currentTarget.value = '';
          if (file && !disabled) onFileSelect(file);
        }}
      />
      <ActionButton icon="attach" buttonProps={buttonProps} render={render} />
      <span className={chatInput('limits')} id={limitsId}>
        {limits}
      </span>
    </>
  );
}
