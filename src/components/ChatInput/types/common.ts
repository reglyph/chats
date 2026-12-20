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
  /** Ordered IDs from the controlled attachments list. */
  attachmentIds?: string[];
  /** Original browser files when using the built-in picker without an uploader. */
  files?: File[];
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
  dropFiles?: string;
  caption?: string;
  sendFailed?: string;
  tooManyFiles?: (maximum: number) => string;
  invalidFile?: (file: File, policy: FilePolicy) => string;
}

export interface ChatInputProps extends Omit<
  React.TextareaHTMLAttributes<HTMLTextAreaElement>,
  'value' | 'defaultValue' | 'children' | 'dangerouslySetInnerHTML'
> {
  value: string;
  onValueChange: (value: string) => void;
  /** Return or resolve false to keep the draft. A pending promise locks the composer. */
  onSend: (payload: SendPayload) => boolean | void | Promise<boolean | void>;
  error?: string;
  sendLabel?: string;
  labels?: Partial<ChatInputLabels>;
  replyTo?: Quote;
  onClearReply?: () => void;
  /** Enable the built-in picker, paste and drag-and-drop. False disables attachments. */
  withAttachments?: boolean;
  attachment?: DraftAttachment;
  /** Controlled uploads, in selection order. Takes precedence over attachment. */
  attachments?: readonly DraftAttachment[];
  /** Additional HTTPS origins allowed to provide image previews. */
  trustedAttachmentOrigins?: readonly string[];
  /** Limits for the picker. The host must also validate files on upload. */
  filePolicy?: FilePolicy;
  onFileSelect?: (file: File) => void;
  /** Append these files to the controlled draft. */
  onFilesSelect?: (files: File[]) => void;
  onRetryUpload?: (index: number) => void;
  onRemoveAttachment?: (index: number) => void;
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
