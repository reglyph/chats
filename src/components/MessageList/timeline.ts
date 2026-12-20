import { isSafeAttachmentUrl } from '../Message/attachmentUrl.js';
import { visibleQuote } from '../Message/visibleQuote.js';
import { groupMessages, paginate, pageSize } from './groups.js';
import type { ChatMessage, MessageListProps } from './types/common.js';

// Apply the same restrictions to custom renderers and live announcements.
function visibleMessage(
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

export function timeline(
  props: MessageListProps,
  dayKey: (iso: string) => string,
  previous?: {
    messages: readonly ChatMessage[];
    ids: Set<string>;
    rows: ChatMessage[];
    days: string[];
    dayKey: (iso: string) => string;
    trustedAttachmentOrigins?: readonly string[];
    loadingOlder?: boolean;
    groups: ReturnType<typeof groupMessages>;
    firstPageSize?: number;
    loading?: boolean;
  },
) {
  const { messages, trustedAttachmentOrigins } = props;
  const known = previous?.ids;
  // The reference client sorts local, unconfirmed sends after all server rows.
  // An incoming message may therefore precede the very first known row.
  const onlyLocal =
    previous &&
    !previous.loadingOlder &&
    !props.loadingOlder &&
    previous.messages.every(
      (row) =>
        row.type === 'outgoing' &&
        (row.delivery === 'sending' ||
          row.delivery === 'unknown' ||
          row.delivery === 'failed'),
    );
  const start =
    known?.size && !onlyLocal
      ? messages.findIndex((row) => known.has(row.id))
      : 0;
  const rows: ChatMessage[] = [];
  const days: string[] = [];
  const ids = new Set<string>();
  const added: ChatMessage[] = [];
  // Reuse validated media and calendar days for immutable rows, including
  // after prepends and for histories larger than the clock's shared cache.
  const shift = Math.max(0, start);
  for (let i = 0; i < messages.length; i++) {
    const message = messages[i];
    const old = i - shift;
    const same = previous?.messages[old] === message;
    const row =
      same && previous.trustedAttachmentOrigins === trustedAttachmentOrigins
        ? previous.rows[old]
        : visibleMessage(message, trustedAttachmentOrigins);
    rows.push(row);
    days.push(
      same && previous.dayKey === dayKey
        ? previous.days[old]
        : dayKey(row.createdAt),
    );
    ids.add(row.id);
    if (
      known &&
      !previous.loading &&
      start >= 0 &&
      i >= start &&
      !known.has(row.id)
    )
      added.push(row);
  }
  const arrivals = new Set(added.map((row) => row.id));
  const firstPageSize = props.virtualize
    ? (((previous?.firstPageSize ?? pageSize) - 1 + shift) % pageSize) + 1
    : undefined;
  const groups = groupMessages(
    rows,
    days,
    previous?.groups,
    arrivals,
    firstPageSize,
  );
  return {
    messages,
    ids,
    rows,
    days,
    loadingOlder: props.loadingOlder,
    dayKey,
    trustedAttachmentOrigins,
    groups,
    firstPageSize,
    pages: firstPageSize ? paginate(groups, firstPageSize) : undefined,
    loading: props.loading,
    incoming: added.filter((row) => row.type === 'incoming'),
    sent: added.some((row) => row.type === 'outgoing'),
  };
}
