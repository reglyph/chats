import type { ChatMessage } from './types/common.js';

export interface Group {
  key: string;
  day: string;
  startsDay: boolean;
  rows: ChatMessage[];
}

export function groupMessages(
  messages: readonly ChatMessage[],
  dayKey: (iso: string) => string,
  previous: Group[] = [],
) {
  const keys = new Set(previous.map((group) => group.key));

  const groups: Group[] = [];
  for (const message of messages) {
    const day = dayKey(message.createdAt);
    const group = groups[groups.length - 1];
    const head = group?.rows[0];
    const startsDay = group?.day !== day;
    if (
      startsDay ||
      message.separatorBefore != null ||
      message.type === 'system' ||
      head.type !== message.type ||
      head.author?.id !== message.author?.id
    ) {
      groups.push({ day, startsDay, key: message.id, rows: [message] });
    } else group.rows.push(message);
  }
  // Keep the existing parent when a prepend extends the first group.
  for (const group of groups) {
    for (const row of group.rows) {
      if (keys.has(row.id)) {
        group.key = row.id;
        break;
      }
    }
  }
  return groups;
}
