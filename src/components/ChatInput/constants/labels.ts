import type { ChatInputLabels } from '../types/common.js';

const fileTypes = new Map([
  ['image/png', 'PNG'],
  ['image/jpeg', 'JPEG'],
  ['image/gif', 'GIF'],
  ['image/webp', 'WebP'],
  ['text/plain', 'TXT'],
  ['application/pdf', 'PDF'],
  ['*/*', 'All files'],
]);

// Keep the advertised limit exact even when the file size formatter rounds.
export function limit(bytes: number) {
  if (bytes % 1048576 === 0) return `${bytes / 1048576} MiB`;
  if (bytes % 1024 === 0) return `${bytes / 1024} KiB`;

  return `${bytes} B`;
}

export const defaultLabels: Required<ChatInputLabels> = {
  replyingTo: (author) => (author ? `Replying to ${author}` : 'Replying'),
  unavailable: 'Original message unavailable',
  cancelReply: 'Cancel reply',
  attachFile: 'Attach file',
  replaceFile: 'Replace file',
  fileLimits: ({ accept, maxBytes, maxFiles }) => {
    const types = accept.map((type) => fileTypes.get(type) ?? type);

    if (maxFiles === 1) return `1 file · ${limit(maxBytes)}`;
    if (maxFiles) return `Up to ${maxFiles} files · ${limit(maxBytes)} each`;

    return `${types.join(', ')} · Up to ${limit(maxBytes)}`;
  },
  uploading: 'Uploading…',
  ready: 'Ready to send',
  retryUpload: 'Retry upload',
  removeAttachment: 'Remove attachment',
  dropFiles: 'Drop files here',
  caption: 'Add a caption…',
  sendFailed: 'Could not send. Try again.',
  duplicateFile: 'This file is already attached. Remove the duplicate.',
  tooManyFiles: (maximum) =>
    `Select up to ${maximum} ${maximum === 1 ? 'file' : 'files'} per message.`,
  invalidFile: (file, policy) =>
    !file.size
      ? 'This file is empty.'
      : file.size > policy.maxBytes
        ? `File too large. Maximum size is ${limit(policy.maxBytes)}.`
        : 'Unsupported file type.',
};
