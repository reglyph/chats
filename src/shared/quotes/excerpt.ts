import type { Attachment } from '../../types/attachment.js';

interface FileContent {
  attachment?: Attachment;
  attachments?: readonly Attachment[];
}

export function filesOf(message: FileContent) {
  return (
    message.attachments ?? (message.attachment ? [message.attachment] : [])
  );
}

export function excerpt(text: string, message: FileContent) {
  const summary =
    text.trim() ||
    filesOf(message)
      .map((file) => file.name)
      .join(', ');

  return Array.from(summary).slice(0, 140).join('');
}
