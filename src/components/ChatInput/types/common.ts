import type * as React from 'react';

export interface SendPayload {
  /** The original draft, including leading and trailing whitespace. */
  text: string;
}

export interface SendButtonRenderProps {
  /** Spread these props onto a native button to keep its focus and keyboard behavior. */
  buttonProps: React.ButtonHTMLAttributes<HTMLButtonElement> & {
    ref: React.Ref<HTMLButtonElement>;
  };
  defaultNode: React.ReactElement;
}

export interface ChatInputProps extends Omit<
  React.TextareaHTMLAttributes<HTMLTextAreaElement>,
  'value' | 'defaultValue' | 'children' | 'dangerouslySetInnerHTML'
> {
  value: string;
  onValueChange: (value: string) => void;
  /** The host decides whether to accept the draft and clear the field. */
  onSend: (payload: SendPayload) => void;
  error?: string;
  sendLabel?: string;
  renderSendButton?: (props: SendButtonRenderProps) => React.ReactNode;
}
