import * as React from 'react';
import { chatInput } from '../../chat-input/chat-input.js';
import { useComposerContext } from '../../contexts/ComposerContext.js';
import type {
  ChatInputProps,
  SendButtonRenderProps,
} from '../../types/common.js';
import { ActionButton } from '../ActionButton/ActionButton.js';

interface SendButtonProps {
  label?: string;
  disabled: boolean;
  onSend: () => void;
  render?: ChatInputProps['renderSendButton'];
}

export const SendButton = React.memo(function SendButton({
  label = 'Send',
  disabled,
  onSend,
  render,
}: SendButtonProps) {
  const { field } = useComposerContext();
  const button = React.useRef<HTMLButtonElement>(null);
  const buttonProps: SendButtonRenderProps['buttonProps'] = {
    'ref': button,
    'type': 'button',
    'className': chatInput('send'),
    'aria-label': label,
    disabled,
    // A second pointer press can blur the field after the button is disabled.
    'onPointerDown': (event) => {
      const tree = event.currentTarget.getRootNode() as Document | ShadowRoot;

      if (tree.activeElement === field.current) event.preventDefault();
    },
    'onClick': (event) => {
      if (!event.defaultPrevented && event.detail <= 1) onSend();
    },
  };

  return <ActionButton icon="send" buttonProps={buttonProps} render={render} />;
});
