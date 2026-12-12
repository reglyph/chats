import type { ChatMessage, SendPayload } from '@reglyph/chats';
import type { RemoteMessage } from './types.js';

export interface Row {
  message: ChatMessage;
  remote?: RemoteMessage;
  request?: SendPayload & { clientId: string };
}

export function outgoing(payload: SendPayload): Row {
  const clientId = crypto.randomUUID();
  return {
    message: {
      id: 'local-' + clientId,
      type: 'outgoing',
      text: payload.text,
      createdAt: new Date().toISOString(),
      delivery: 'sending',
    },
    request: { ...payload, clientId },
  };
}

const rank = { sent: 1, delivered: 2, seen: 3 };

function confirmed(record: RemoteMessage, viewer: string, previous?: Row): Row {
  const id = previous?.message.id ?? 'remote-' + record.id;
  const { body: text, createdAt } = record;
  const fields = { id, createdAt, text };
  if (record.kind === 'system') {
    return { remote: record, message: { ...fields, type: 'system' } };
  }
  const { senderId } = record;
  if (senderId !== viewer) {
    return {
      remote: record,
      message: {
        ...fields,
        type: 'incoming',
        author: { id: senderId, name: senderId },
      },
    };
  }
  const last = previous?.remote?.delivery ?? 'sent';
  const next = record.delivery ?? 'sent';
  const delivery = rank[next] > rank[last] ? next : last;
  return {
    remote: { ...record, delivery },
    message: { ...fields, type: 'outgoing', delivery },
  };
}

// A server ID identifies a record. Only this viewer's request ID can confirm a local send.
export function reconcile(
  rows: Row[],
  records: RemoteMessage[],
  viewer: string,
): Row[] {
  if (!records.length) return rows;
  const byId = new Map<string, Row>();
  const byRequest = new Map<string, Row>();
  const index = (row: Row) => {
    const { remote, request } = row;
    if (remote) byId.set(remote.id, row);
    if (request) byRequest.set(request.clientId, row);
  };
  rows.forEach(index);
  const merged = new Set(rows);
  for (const record of records) {
    const ownRequest = record.senderId === viewer && record.clientId;
    const saved = byId.get(record.id);
    const local = ownRequest ? byRequest.get(ownRequest) : undefined;
    if (ownRequest) byRequest.delete(ownRequest);
    // An event without the request key may have arrived before its POST.
    // Join the two rows even when the event is already a newer revision.
    if (saved?.remote && local?.request && local !== saved) {
      merged.delete(saved);
      merged.delete(local);
      const latest =
        saved.remote.version >= record.version ? saved.remote : record;
      const joined = confirmed(
        { ...latest, clientId: record.clientId },
        viewer,
        {
          ...saved,
          message: local.message,
        },
      );
      merged.add(joined);
      index(joined);
      continue;
    }
    const match = saved ?? local;
    if (match?.remote && match.remote.version >= record.version) continue;
    const row = confirmed(record, viewer, match);
    if (match) merged.delete(match);
    merged.add(row);
    index(row);
  }
  return [...merged].sort(
    (a, b) => (a.remote?.seq ?? Infinity) - (b.remote?.seq ?? Infinity),
  );
}
