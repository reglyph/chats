import type { ChatInputLabels } from './types/common.js';

const fileTypes = new Map([
  ['image/png', 'PNG'],
  ['image/jpeg', 'JPEG'],
  ['text/plain', 'TXT'],
]);

// Keep the advertised limit exact even when the file size formatter rounds.
function limit(bytes: number) {
  if (bytes % 1048576 === 0) return `${bytes / 1048576} MiB`;
  if (bytes % 1024 === 0) return `${bytes / 1024} KiB`;
  return `${bytes} B`;
}

export const defaultLabels: ChatInputLabels = {
  replyingTo: (author) => `Replying to ${author}`,
  unavailable: 'Original message unavailable',
  cancelReply: 'Cancel reply',
  attachFile: 'Attach file',
  replaceFile: 'Replace file',
  fileLimits: ({ accept, maxBytes }) => {
    const types = accept.map((type) => fileTypes.get(type) ?? type);
    return `${types.join(', ')} · Up to ${limit(maxBytes)}`;
  },
  uploading: 'Uploading…',
  ready: 'Ready to send',
  retryUpload: 'Retry upload',
  removeAttachment: 'Remove attachment',
};
