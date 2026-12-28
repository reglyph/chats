import type { Attachment, DraftAttachment } from '../../types/index.js';

/** A new controller identifies each selection, including reselection of the same File. */
export class DraftFile {
  constructor(public draft: DraftAttachment) {}

  private operation?: AbortController;
  private preview?: string;
  private uploaded?: Attachment;
  retry?: File;

  start(file: File) {
    this.clear();
    this.operation = new AbortController();

    if (/^image\/(png|jpeg|gif|webp)$/.test(file.type))
      this.preview = URL.createObjectURL(file);

    return { signal: this.operation.signal, previewUrl: this.preview };
  }

  ready(result: Attachment) {
    this.uploaded = result;

    return this.preview ? { ...result, url: this.preview } : result;
  }

  release(file?: Attachment) {
    const result = this.uploaded ?? file;

    this.clear();

    return result;
  }

  clear() {
    this.operation?.abort();
    this.operation = undefined;
    this.uploaded = undefined;
    this.retry = undefined;

    if (this.preview) URL.revokeObjectURL(this.preview);

    this.preview = undefined;
  }
}
