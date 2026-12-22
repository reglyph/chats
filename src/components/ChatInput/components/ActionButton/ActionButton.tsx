import { chatInput } from '../../chat-input/chat-input.js';
import type {
  ChatInputButtonRenderProps,
  ChatInputProps,
} from '../../types/common.js';

interface ActionButtonProps {
  icon: 'attach' | 'send';
  buttonProps: ChatInputButtonRenderProps['buttonProps'];
  render?: ChatInputProps['renderSendButton'];
}

export function ActionButton({ icon, buttonProps, render }: ActionButtonProps) {
  const defaultNode = (
    <button part={icon} {...buttonProps}>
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
        {icon === 'send' ? (
          <path d="M21 3 3 10.5l7.5 3L13.5 21 21 3ZM10.5 13.5 21 3" />
        ) : (
          <path d="m20 11-8.5 8.5a5.65 5.65 0 0 1-8-8l9-9a4 4 0 0 1 5.66 5.66l-9 9a2 2 0 0 1-2.83-2.83l8-8" />
        )}
      </svg>
    </button>
  );

  return render ? render({ buttonProps, defaultNode }) : defaultNode;
}
