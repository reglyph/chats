import * as React from 'react';
import type { FilePolicy } from '../../../../Message/index.js';
import { useComposerContext } from '../../../contexts/ComposerContext.js';
import { ActionButton } from '../../../components/ActionButton/ActionButton.js';
import { chatInput } from '../../../chat-input/chat-input.js';
import type {
  ChatInputButtonRenderProps,
  ChatInputProps,
} from '../../../types/common.js';

interface FilePickerProps {
  policy: FilePolicy;
  replace: boolean;
  multiple: boolean;
  onSelect: (files: File[]) => void;
  render?: ChatInputProps['renderAttachButton'];
}

export const FilePicker = React.memo(function FilePicker({
  policy,
  replace,
  multiple,
  onSelect,
  render,
}: FilePickerProps) {
  const { labels, locked: disabled } = useComposerContext();
  const input = React.useRef<HTMLInputElement>(null);
  const button = React.useRef<HTMLButtonElement>(null);
  const limitsId = React.useId();
  const buttonProps: ChatInputButtonRenderProps['buttonProps'] = {
    'ref': button,
    'type': 'button',
    'className': chatInput('attach'),
    'aria-label': replace ? labels.replaceFile : labels.attachFile,
    'aria-describedby': limitsId,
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
        multiple={multiple}
        accept={
          policy.accept.includes('*/*') ? undefined : policy.accept.join(',')
        }
        onChange={(event) => {
          const files = Array.from(event.currentTarget.files ?? []);

          // Keep the host in control and allow selecting the same file again.
          event.currentTarget.value = '';

          if (files.length && !disabled) onSelect(files);
        }}
      />
      <div className={chatInput('picker')}>
        <ActionButton icon="attach" buttonProps={buttonProps} render={render} />
        <span className={chatInput('limits')} id={limitsId} role="tooltip">
          {labels.fileLimits(policy)}
        </span>
      </div>
    </>
  );
});
