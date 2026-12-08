import { randomUUID } from 'node:crypto';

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

function conversation(rows = []) {
  // The change log indexes revisions, independent of pagination by sequence.
  const changes = [];

  function save(row) {
    rows[row.seq - 1] = row;
    changes.push(row);
    return row;
  }

  function delivered(viewerId, page) {
    for (const item of page) {
      const row = rows[item.seq - 1];
      if (row.senderId !== viewerId && row.delivery === 'sent') {
        save({ ...row, delivery: 'delivered', version: row.version + 1 });
      }
    }
  }

  return {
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
      delivered(viewerId, changes.slice(start));
      return { items: changes.slice(start), after: String(changes.length) };
    },

    send(senderId, clientId, body, idempotent) {
      if (
        typeof clientId !== 'string' ||
        !clientId.trim() ||
        clientId.length > 128 ||
        typeof body !== 'string' ||
        !body.trim() ||
        body.length > 4096
      ) {
        throw new ApiError(400, 'INVALID_MESSAGE');
      }
      if (idempotent) {
        const existing = rows.find(
          (row) => row.senderId === senderId && row.clientId === clientId,
        );
        if (existing) {
          if (existing.body !== body) throw new ApiError(409, 'KEY_CONFLICT');
          return existing;
        }
      }
      if (rows.length >= 512) throw new ApiError(507, 'HISTORY_FULL');
      const seq = rows.length + 1;
      return save({
        id: `m-${seq}`,
        seq,
        clientId,
        senderId,
        body,
        version: 1,
        createdAt: new Date().toISOString(),
        delivery: 'sent',
      });
    },

    read(viewerId, messageId) {
      const end = rows.find((row) => row.id === messageId);
      if (!end) throw new ApiError(404, 'MESSAGE_NOT_FOUND');
      for (const row of rows.slice(0, end.seq)) {
        if (row.senderId !== viewerId && row.delivery !== 'seen') {
          save({ ...row, delivery: 'seen', version: row.version + 1 });
        }
      }
    },
  };
}

export function createStore() {
  const rooms = new Map();
  const sessions = new Map();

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
          a: conversation(seedHistory()),
          b: conversation(),
        });
      }
      if (sessions.size >= 256) sessions.delete(sessions.keys().next().value);
      const token = randomUUID();
      const dialogId = viewerId === 'guest' ? 'b' : 'a';
      sessions.set(`Bearer ${token}`, {
        viewerId,
        dialogId,
        room: rooms.get(widgetId),
      });
      return { viewerId, dialogId, token };
    },

    access(authorization, id, failure) {
      if (failure === 'session') sessions.delete(authorization);
      const session = sessions.get(authorization);
      if (!session) throw new ApiError(401, 'SESSION_EXPIRED', 'session');
      const { viewerId, dialogId, room } = session;
      if (failure === 'dialog' || (viewerId !== 'agent' && id !== dialogId)) {
        throw new ApiError(403, 'DIALOG_FORBIDDEN', 'dialog');
      }
      return { viewerId, dialog: room[id] };
    },
  };
}
