import type { ChatMessage } from '../types/common.js';

export const pageSize = 32;

export interface Group {
  key: string;
  day: string;
  startsDay: boolean;
  rows: ChatMessage[];
  arrivals?: ReadonlySet<string>;
}

export function groupMessages(
  messages: readonly ChatMessage[],
  days: readonly string[],
  previous: Group[] = [],
  arrivals: ReadonlySet<string> = new Set(),
  firstPageSize?: number,
) {
  const keys = new Map(previous.map((group) => [group.key, group]));

  const groups: Group[] = [];

  for (let index = 0; index < messages.length; index++) {
    const message = messages[index];
    const day = days[index];
    const group = groups[groups.length - 1];
    const head = group?.rows[0];
    const startsDay = group?.day !== day;

    if (
      startsDay ||
      (firstPageSize &&
        index >= firstPageSize &&
        (index - firstPageSize) % pageSize === 0) ||
      message.separatorBefore != null ||
      message.type === 'system' ||
      head.type !== message.type ||
      head.author?.id !== message.author?.id
    ) {
      groups.push({ day, startsDay, key: message.id, rows: [message] });
    } else group.rows.push(message);
    if (arrivals.has(message.id)) groups[groups.length - 1].arrivals = arrivals;
  }

  // Keep the existing parent when a prepend extends the first group.
  for (const [index, group] of groups.entries()) {
    for (const row of group.rows) {
      const saved = keys.get(row.id);

      if (saved) {
        group.key = row.id;

        if (
          saved.day === group.day &&
          saved.startsDay === group.startsDay &&
          !saved.arrivals &&
          !group.arrivals &&
          saved.rows.length === group.rows.length &&
          saved.rows.every((item, i) => item === group.rows[i])
        )
          groups[index] = saved;

        break;
      }
    }
  }

  return groups;
}
