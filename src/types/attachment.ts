export interface Attachment {
  id: string;
  kind: 'image' | 'file';
  name: string;
  size: number;
  url?: string;
  alt?: string;
}

export interface FilePolicy {
  accept: readonly string[];
  maxBytes: number;
  /** Maximum number of files per message. */
  maxFiles?: number;
}
