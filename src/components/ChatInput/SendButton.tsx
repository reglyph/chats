import { chatInput } from './chat-input/chat-input.js';
import type { ChatInputProps, SendButtonRenderProps } from './types/common.js';

interface SendButtonProps {
  buttonProps: SendButtonRenderProps['buttonProps'];
  render?: ChatInputProps['renderSendButton'];
}

export function SendButton({ buttonProps, render }: SendButtonProps) {
  const defaultNode = (
    <button {...buttonProps}>
      <svg
        className={chatInput('icon')}
        aria-hidden="true"
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M21 3 3 10.5l7.5 3L13.5 21 21 3ZM10.5 13.5 21 3" />
      </svg>
    </button>
  );

  return render ? render({ buttonProps, defaultNode }) : defaultNode;
}
