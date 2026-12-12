import type * as React from 'react';
import type {
  DraftAttachment,
  FilePolicy,
  Quote,
} from '../../Message/index.js';

export interface SendPayload {
  /** The original draft, including leading and trailing whitespace. */
  text: string;
  /** The uploaded file ID. */
  attachmentId?: string;
  /** The original message's server ID. */
  replyToId?: string;
}

export interface SendButtonRenderProps {
  /** Spread these props onto a native button to keep its focus and keyboard behavior. */
  buttonProps: React.ButtonHTMLAttributes<HTMLButtonElement> & {
    ref: React.Ref<HTMLButtonElement>;
  };
  defaultNode: React.ReactElement;
}

export type ChatInputButtonRenderProps = SendButtonRenderProps;

export interface ChatInputLabels {
  replyingTo: (author: string) => string;
  unavailable: string;
  cancelReply: string;
  attachFile: string;
  replaceFile: string;
  fileLimits: (policy: FilePolicy) => string;
  uploading: string;
  ready: string;
  retryUpload: string;
  removeAttachment: string;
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
  labels?: Partial<ChatInputLabels>;
  replyTo?: Quote;
  onClearReply?: () => void;
  attachment?: DraftAttachment;
  /** Additional HTTPS origins allowed to provide image previews. */
  trustedAttachmentOrigins?: readonly string[];
  /** The picker is available only with both a policy and a selection handler. */
  filePolicy?: FilePolicy;
  onFileSelect?: (file: File) => void;
  onRetryUpload?: () => void;
  onRemoveAttachment?: () => void;
  formatFileSize?: (bytes: number) => string;
  renderReply?: (props: {
    replyTo: Quote;
    defaultNode: React.ReactNode;
  }) => React.ReactNode;
  renderAttachment?: (props: {
    attachment: DraftAttachment;
    defaultNode: React.ReactNode;
  }) => React.ReactNode;
  renderAttachButton?: (props: ChatInputButtonRenderProps) => React.ReactNode;
  renderSendButton?: (props: SendButtonRenderProps) => React.ReactNode;
}
