import type { Attachment } from '../../../types/index.js';

export function isImageFile(file: File) {
  return /^image\/(png|jpeg|gif|webp|avif|bmp)$/i.test(file.type);
}

/** Create a local message attachment. Revoke its URL when the message leaves the chat. */
export function createLocalAttachment(
  file: File,
): Attachment & { url: string } {
  const image = isImageFile(file);
  // Keep unknown file formats download-only in the local preview.
  const blob =
    image || file.type === 'application/pdf' || file.type === 'text/plain'
      ? file
      : new Blob([file], { type: 'application/octet-stream' });
  const url = URL.createObjectURL(blob);

  return {
    id: url,
    name: file.name,
    size: file.size,
    url,
    kind: image ? 'image' : 'file',
  };
}

export function formatFileSize(bytes: number): string {
  const units = ['B', 'kB', 'MB', 'GB', 'TB'];
  let unit = 0;

  while (bytes >= 1000 && unit < units.length - 1) {
    bytes /= 1000;
    unit++;
  }

  return `${Math.round(bytes * 10) / 10} ${units[unit]}`;
}
