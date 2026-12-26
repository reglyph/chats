import type { Attachment } from './attachment.js';

export type DraftAttachment =
  | { state: 'uploading'; name: string; previewUrl?: string }
  | {
      state: 'failed';
      name: string;
      error: string;
      retryable?: boolean;
      previewUrl?: string;
    }
  | { state: 'ready'; file: Attachment };

export interface SendPayload {
  /** The original draft, including leading and trailing whitespace. */
  text: string;
  /** The uploaded file ID. */
  attachmentId?: string;
  /** Ordered IDs from the controlled attachments list. */
  attachmentIds?: string[];
  /** Original browser files when using the built-in picker without an uploader. */
  files?: File[];
  /** The original row ID for built-in replies, or the ID of the controlled quote. */
  replyToId?: string;
}
