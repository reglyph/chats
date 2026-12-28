/** A file shown in history or returned by a successful upload. */
export interface Attachment {
  /** Stable file ID used by the draft when the upload is ready. */
  id: string;
  kind: 'image' | 'file';
  name: string;
  /** File size in bytes. */
  size: number;
  /** Omit the URL for a file the viewer cannot open or download. */
  url?: string;
  /** Describes an image preview. The file name is the fallback. */
  alt?: string;
}

/** Limits for one message. A supplied policy replaces the local picker's defaults. */
export interface FilePolicy {
  /** Exact MIME types in the widget. The React picker also supports patterns and extensions. */
  accept: readonly string[];
  /** Inclusive upper bound in bytes for each nonempty file. */
  maxBytes: number;
  /** Omit for no count limit in a custom React policy or a single file in the widget. */
  maxFiles?: number;
}
