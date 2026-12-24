import {
  defaultLabels,
  limit,
} from '../../components/ChatInput/constants/labels.js';
import { defaults } from '../../components/MessageList/constants/labels.js';
import type { ChatInputLabels } from '../../components/index.js';

export const widgetLabels = {
  ...defaults,
  ...defaultLabels,
  open: 'Open support',
  close: 'Close support',
  minimize: 'Minimize support',
  panel: 'Support chat',
  heading: 'Support',
  messages: 'Messages',
  unread: '{count} unread messages',
  unreadOne: '1 unread message',
  you: 'You',
  input: 'Message',
  placeholder: 'Type a message…',
  send: 'Send',
  replyingTo: 'Replying to {author}',
  fileLimits: 'Up to {count} files · {size} each',
  fileLimit: '1 file · {size}',
  tooManyFiles: 'Select up to {count} files per message.',
  invalidFile: 'Check the file type and size.',
  uploadFailed: 'Upload failed. Try again or remove the file.',
  loadFile: 'Load file',
  loadingFile: 'Loading file',
  retryDownload: 'Retry download',
  editWithoutFiles: 'Edit without attachments',
  editWithoutQuote: 'Edit without quote',
  editMessage: 'Edit message',
  connecting: 'Connecting…',
  connectionError: 'Could not connect to support.',
  expired: 'Session expired.',
  reconnect: 'Reconnect',
  denied: 'Conversation unavailable.',
  historyError: 'Could not load messages.',
  olderError: 'Could not load older messages.',
  checking: 'Checking history',
  checkError: 'Could not check history.',
  updateError: 'Updates paused.',
  readError: 'Could not mark as read.',
};

export function composerLabels(labels: typeof widgetLabels): ChatInputLabels {
  return {
    ...labels,
    replyingTo: (author) => labels.replyingTo.replace('{author}', () => author),
    fileLimits: ({ maxFiles = 1, maxBytes }) =>
      (maxFiles === 1 ? labels.fileLimit : labels.fileLimits)
        .replace('{count}', String(maxFiles))
        .replace('{size}', limit(maxBytes)),
    tooManyFiles: (count) =>
      labels.tooManyFiles.replace('{count}', String(count)),
    invalidFile: () => labels.invalidFile,
  };
}
