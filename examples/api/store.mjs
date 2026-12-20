import { createHash, randomUUID } from 'node:crypto';
import { filePolicy } from './filePolicy.mjs';

export class ApiError extends Error {
  constructor(status, code, scope = 'operation') {
    super(code);
    this.status = status;
    this.scope = scope;
  }
}

// Two orders per day. The 30/31 and 60/61 page joins are mid-group.
function seedHistory() {
  const locations = [
    'City Centre',
    'North End',
    'Marina',
    'Lakeside',
    'Old Town',
    'Green Park',
    'West Pier',
    'River Street',
    'Harbour',
    'Central Station',
  ];
  return locations.flatMap((location, order) => {
    const number = 2472 + order;
    const exchange = [
      ['visitor', `Could you check order #${number}?`],
      ['agent', 'Of course. What would you like to change?'],
      ['visitor', 'I will be away when it arrives.'],
      ['visitor', 'Could I pick it up instead?'],
      ['agent', `Yes. Is our ${location} desk convenient?`],
      ['visitor', 'Perfect. When does the desk close?'],
      ['visitor', 'I finish work at five.'],
      ['agent', 'It stays open until seven.'],
      ['agent', `Order #${number} is ready for collection at ${location}.`],
    ];
    return exchange.map(([senderId, body], index) => {
      const seq = order * exchange.length + index + 1;
      const time = Date.UTC(
        2026,
        11,
        1 + Math.floor(order / 2),
        9 + (order % 2) * 4,
        index,
      );
      return {
        id: `m-${seq}`,
        seq,
        version: 1,
        senderId,
        body,
        createdAt: new Date(time).toISOString(),
        delivery: 'seen',
      };
    });
  });
}

function cursor(value, max) {
  if (!/^\d+$/.test(value) || Number(value) > max) {
    throw new ApiError(400, 'INVALID_CURSOR');
  }
  return Number(value);
}

function fingerprint(body, attachmentIds, replyToId) {
  return createHash('sha256')
    .update(JSON.stringify([body, attachmentIds, replyToId]))
    .digest('hex');
}

function attachmentsOf(row) {
  return row.attachments ?? (row.attachment ? [row.attachment] : []);
}

function savedFingerprint(row) {
  return fingerprint(
    row.body,
    attachmentsOf(row).map((file) => file.id),
    row.replyTo?.id,
  );
}

function excerpt(row) {
  if (row.unavailable) return 'Message unavailable';
  const text =
    row.body.trim() ||
    attachmentsOf(row)
      .map((file) => file.name)
      .join(', ');
  return Array.from(text).slice(0, 140).join('');
}

function isUnread(row, viewerId) {
  return (
    !row.unavailable && row.senderId !== viewerId && row.delivery !== 'seen'
  );
}

function conversation(rows, quota) {
  // The change log indexes revisions, independent of pagination by sequence.
  const changes = [];
  const deletedRequests = new Map();
  const files = new Map();

  function getFile(id, viewerId, publishing = false) {
    const file = files.get(id);
    const mayRead = file?.published || file?.owner === viewerId;
    if (!mayRead || (publishing && file.published)) {
      throw new ApiError(403, 'ATTACHMENT_UNAVAILABLE', 'resource');
    }
    return file;
  }

  function quote(id) {
    const row = rows.find((item) => item.id === id);
    if (!row || row.unavailable) {
      throw new ApiError(403, 'QUOTE_UNAVAILABLE', 'resource');
    }
    return {
      id,
      state: 'available',
      author: row.senderId,
      excerpt: excerpt(row),
    };
  }

  function save(row) {
    rows[row.seq - 1] = row;
    changes.push(row);
    return row;
  }

  function delivered(viewerId, page) {
    for (const item of page) {
      const row = rows[item.seq - 1];
      if (
        !row.unavailable &&
        row.senderId !== viewerId &&
        row.delivery === 'sent'
      ) {
        save({ ...row, delivery: 'delivered', version: row.version + 1 });
      }
    }
  }

  return {
    summary(viewerId) {
      const last = rows.at(-1);
      return {
        unreadCount: rows.filter((row) => isUnread(row, viewerId)).length,
        ...(last && { preview: excerpt(last), updatedAt: last.createdAt }),
      };
    },

    history(viewerId, query) {
      const end = cursor(query.get('before') ?? rows.length, rows.length);
      const limit = cursor(query.get('limit') ?? 30, 100);
      if (!limit) throw new ApiError(400, 'INVALID_LIMIT');
      const start = Math.max(0, end - limit);
      delivered(viewerId, rows.slice(start, end));
      return {
        items: rows.slice(start, end),
        before: start ? String(start) : null,
        after: String(changes.length),
      };
    },

    events(viewerId, query) {
      const start = cursor(query.get('after'), changes.length);
      delivered(viewerId, changes.slice(start).filter(Boolean));
      return {
        items: changes.slice(start).filter(Boolean),
        after: String(changes.length),
      };
    },

    upload(viewerId, { name, type, data }) {
      if (quota.count >= 512 || quota.bytes + data.length > 128 * 1024 * 1024) {
        throw new ApiError(507, 'STORAGE_FULL');
      }
      const attachment = {
        id: randomUUID(),
        kind: type.startsWith('image/') ? 'image' : 'file',
        name,
        size: data.length,
      };
      files.set(attachment.id, {
        attachment,
        type,
        data,
        owner: viewerId,
        published: false,
      });
      quota.bytes += data.length;
      quota.count++;
      return attachment;
    },

    download(viewerId, id) {
      const { data, type } = getFile(id, viewerId);
      return { data, type };
    },

    send(
      senderId,
      { clientId, text: body, attachmentId, attachmentIds, replyToId },
      idempotent,
    ) {
      const ids =
        attachmentIds === undefined
          ? attachmentId === undefined
            ? []
            : [attachmentId]
          : attachmentIds;
      if (
        typeof clientId !== 'string' ||
        !clientId.trim() ||
        clientId.length > 128 ||
        typeof body !== 'string' ||
        (attachmentIds !== undefined && attachmentId !== undefined) ||
        !Array.isArray(ids) ||
        ids.length > filePolicy.maxFiles ||
        (!ids.length && (!body.trim() || attachmentIds !== undefined)) ||
        ids.some((id) => typeof id !== 'string' || !id.trim()) ||
        new Set(ids).size !== ids.length ||
        (replyToId !== undefined && typeof replyToId !== 'string') ||
        body.length > 4096
      ) {
        throw new ApiError(400, 'INVALID_MESSAGE');
      }
      if (idempotent) {
        const existing = rows.find(
          (row) => row.senderId === senderId && row.clientId === clientId,
        );
        if (existing) {
          const previous =
            deletedRequests.get(existing.id) ?? savedFingerprint(existing);
          if (previous !== fingerprint(body, ids, replyToId)) {
            throw new ApiError(409, 'KEY_CONFLICT');
          }
          return existing;
        }
      }
      if (rows.length >= 512) throw new ApiError(507, 'HISTORY_FULL');
      const replyTo = replyToId === undefined ? undefined : quote(replyToId);
      // Validate the entire selection before publishing any of its files.
      const selected = ids.map((id) => getFile(id, senderId, true));
      for (const file of selected) file.published = true;
      const seq = rows.length + 1;
      return save({
        id: randomUUID(),
        seq,
        clientId,
        senderId,
        body,
        ...(attachmentIds
          ? { attachments: selected.map((file) => file.attachment) }
          : { attachment: selected[0]?.attachment }),
        replyTo,
        version: 1,
        createdAt: new Date().toISOString(),
        delivery: 'sent',
      });
    },

    deleteMessage(viewerId, id) {
      const row = rows.find((item) => item.id === id);
      if (!row || row.senderId !== viewerId) {
        throw new ApiError(403, 'MESSAGE_UNAVAILABLE', 'resource');
      }
      if (row.unavailable) return;
      const { body, attachment, attachments, replyTo, ...metadata } = row;
      if (row.clientId) {
        deletedRequests.set(
          id,
          savedFingerprint({ body, attachment, attachments, replyTo }),
        );
      }
      for (const file of attachmentsOf(row)) {
        files.delete(file.id);
        quota.count--;
        quota.bytes -= file.size;
      }
      // Remove stale content even for callers replaying the initial cursor.
      // Keep the slots so existing cursors remain valid.
      for (let i = 0; i < changes.length; i++) {
        if (changes[i]?.id === id || changes[i]?.replyTo?.id === id)
          changes[i] = null;
      }
      save({
        ...metadata,
        body: '',
        unavailable: true,
        version: row.version + 1,
      });
      for (const reply of rows) {
        if (reply.replyTo?.id === id) {
          save({
            ...reply,
            replyTo: { id, state: 'unavailable' },
            version: reply.version + 1,
          });
        }
      }
    },

    read(viewerId, messageId) {
      const end = rows.find((row) => row.id === messageId);
      if (!end) throw new ApiError(404, 'MESSAGE_NOT_FOUND');
      for (const row of rows.slice(0, end.seq)) {
        if (isUnread(row, viewerId)) {
          save({ ...row, delivery: 'seen', version: row.version + 1 });
        }
      }
    },
  };
}

const contacts = {
  a: { title: 'Alex Morgan', status: 'online' },
  b: { title: 'Guest', status: 'offline' },
  agent: { title: 'Mia Chen', status: 'online' },
};

export function createStore() {
  const rooms = new Map();
  const sessions = new Map();
  const quota = { count: 0, bytes: 0 };

  function authorize(authorization, failure) {
    if (failure === 'session') sessions.delete(authorization);
    const session = sessions.get(authorization);
    if (!session) throw new ApiError(401, 'SESSION_EXPIRED', 'session');
    if (failure === 'dialog')
      throw new ApiError(403, 'DIALOG_FORBIDDEN', 'dialog');
    return session;
  }

  return {
    open(authorization, widgetId) {
      const viewerId = /^Bearer demo-(visitor|guest|agent)$/.exec(
        authorization,
      )?.[1];
      if (!viewerId) throw new ApiError(401, 'INVALID_IDENTITY', 'session');
      if (
        typeof widgetId !== 'string' ||
        !/^[a-zA-Z0-9_-]{1,64}$/.test(widgetId)
      ) {
        throw new ApiError(400, 'INVALID_WIDGET');
      }
      if (!rooms.has(widgetId)) {
        if (rooms.size >= 64) throw new ApiError(507, 'ROOM_LIMIT');
        rooms.set(widgetId, {
          a: conversation(seedHistory(), quota),
          b: conversation([], quota),
        });
      }
      if (sessions.size >= 256) sessions.delete(sessions.keys().next().value);
      const token = randomUUID();
      const dialogId = viewerId === 'guest' ? 'b' : 'a';
      const room = rooms.get(widgetId);
      sessions.set(`Bearer ${token}`, {
        viewerId,
        dialogs: viewerId === 'agent' ? room : { [dialogId]: room[dialogId] },
      });
      return { viewerId, dialogId, token };
    },

    dialogs(authorization, failure) {
      const { viewerId, dialogs } = authorize(authorization, failure);
      return Object.entries(dialogs).map(([id, dialog]) => ({
        id,
        ...contacts[viewerId === 'agent' ? id : 'agent'],
        ...dialog.summary(viewerId),
      }));
    },

    access(authorization, id, failure) {
      const { viewerId, dialogs } = authorize(authorization, failure);
      if (!Object.hasOwn(dialogs, id)) {
        throw new ApiError(403, 'DIALOG_FORBIDDEN', 'dialog');
      }
      return { viewerId, dialog: dialogs[id] };
    },
  };
}
