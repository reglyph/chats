import type { SendPayload } from '../../../types/draft.js';
import type * as React from 'react';
import type {
  DraftAttachment,
  FilePolicy,
  Quote,
} from '../../../types/index.js';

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
  duplicateFile?: string;
  tooManyFiles?: (maximum: number) => string;
  invalidFile?: (file: File, policy: FilePolicy) => string;
}

/** Composer options. Use ComponentProps<typeof ChatInput> to preserve the controlled writer check in wrappers. */
export interface ChatInputProps extends Omit<
  React.TextareaHTMLAttributes<HTMLTextAreaElement>,
  'value' | 'defaultValue' | 'children' | 'dangerouslySetInnerHTML'
> {
  /** Pass a string to control the draft, including clearing it after a send. */
  value?: string;
  /** Initial text when the composer owns the draft. */
  defaultValue?: string;
  /** Observe text edits and local resets. In controlled mode, update value here or in onChange. */
  onValueChange?: (value: string) => void;
  /**
   * Submit a draft. Return the request Promise to lock the composer until it settles.
   * False keeps the draft. A throw, rejection or unsuccessful fetch Response also shows sendFailed.
   * Other resolutions accept the draft. Clear any controlled state in your own handler.
   */
  onSend: (payload: SendPayload) => boolean | void | Promise<unknown>;
  /** Focus without scrolling or highlighting on mount or when changed to true. */
  autoFocus?: boolean;
  error?: string;
  sendLabel?: string;
  labels?: Partial<ChatInputLabels>;
  /** Pass this prop, even as undefined, to manage the reply yourself. */
  replyTo?: Quote | undefined;
  onClearReply?: () => void;
  /** Enable the built-in picker, paste and drag-and-drop. False disables attachments. */
  withAttachments?: boolean;
  attachment?: DraftAttachment;
  /** Controlled uploads, in selection order. Takes precedence over attachment. */
  attachments?: readonly DraftAttachment[];
  /** Exact HTTPS origins for absolute preview URLs, without a path or trailing slash. */
  trustedAttachmentOrigins?: readonly string[];
  /** Limits for the picker. The host must also validate files on upload. */
  filePolicy?: FilePolicy;
  /** Select one replacement file. Validate and upload it in the host. */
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

// Keep ChatInputProps extendable by host wrappers. Require a writer when the
// JSX call site supplies a concrete controlled value, unless explicitly static.
type Controlled =
  | Required<Pick<ChatInputProps, 'onValueChange'>>
  | Required<Pick<ChatInputProps, 'onChange'>>
  | { readOnly: true }
  | { disabled: true };

type Props = ChatInputProps & React.RefAttributes<HTMLTextAreaElement>;
// Preserve forwardRef's marker for typed wrappers without widening the JSX overloads.
export interface ChatInputComponent extends Pick<
  React.ExoticComponent<unknown>,
  '$$typeof'
> {
  <P extends Props>(
    props: P &
      Record<Exclude<keyof P, keyof Props | `data-${string}`>, never> &
      (P extends { value: string } ? Controlled : unknown),
  ): React.ReactElement | null;
  // ComponentProps extracts the final signature. Keep the same writer
  // requirement when an app re-exports the component through a wrapper.
  (
    props: Props & (Controlled | { value?: undefined }),
  ): React.ReactElement | null;
  displayName?: string;
}

export type { SendPayload } from '../../../types/draft.js';
