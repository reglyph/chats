import { isSafeAttachmentUrl } from '../../../shared/attachments/utils/isSafeAttachmentUrl.js';
import { visibleQuote } from '../../../shared/quotes/visibleQuote.js';
import type { ChatMessage } from '../types/common.js';

// Apply the same restrictions to custom renderers and live announcements.
export function visibleMessage(
  row: ChatMessage,
  origins?: readonly string[],
): ChatMessage {
  if (row.unavailable) {
    const { id, createdAt, type, separatorBefore } = row;

    return {
      id,
      createdAt,
      type,
      separatorBefore,
      text: '',
      unavailable: true,
    };
  }

  const { attachment, attachments, replyTo } = row;

  if (replyTo?.state === 'unavailable')
    row = { ...row, replyTo: visibleQuote(replyTo) };
  if (attachments && attachment) {
    row = { ...row, attachment: undefined };
  } else if (attachment?.url && !isSafeAttachmentUrl(attachment.url, origins)) {
    row = { ...row, attachment: { ...attachment, url: undefined } };
  }
  if (attachments) {
    const safe = attachments.map((file) =>
      file.url && !isSafeAttachmentUrl(file.url, origins)
        ? { ...file, url: undefined }
        : file,
    );

    if (safe.some((file, index) => file !== attachments[index]))
      row = { ...row, attachments: safe };
  }

  return row;
}
