export interface Attachment {
  id: string;
  kind: 'image' | 'file';
  name: string;
  size: number;
  url?: string;
  alt?: string;
}

export type Quote =
  | { id: string; state: 'available'; author: string; excerpt: string }
  | { id: string; state: 'unavailable' };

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

export interface FilePolicy {
  accept: readonly string[];
  maxBytes: number;
  /** Maximum number of files per message. */
  maxFiles?: number;
}
