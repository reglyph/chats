import { createServer } from 'node:http';
import { once } from 'node:events';
import { ApiError, createStore } from './store.mjs';

const origins = new Set([
  'http://127.0.0.1:5189',
  'http://127.0.0.1:5173',
  'http://localhost:4189',
]);

function alternateRow(row) {
  return {
    message_id: row.id,
    request_id: row.clientId,
    position: row.seq,
    revision: row.version,
    author: row.senderId,
    content: row.body,
    timestamp: Date.parse(row.createdAt),
    receipt: { sent: 1, delivered: 2, seen: 3 }[row.delivery],
  };
}

async function readJson(request) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size <= 32768) chunks.push(chunk);
  }
  if (size > 32768) throw new ApiError(413, 'REQUEST_TOO_LARGE');
  try {
    const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (body && typeof body === 'object') return body;
  } catch {
    // Keep parser details and user data out of error responses.
  }
  throw new ApiError(400, 'INVALID_JSON');
}

async function handle(request, response, store) {
  const { method, headers } = request;
  const { origin, authorization } = headers;
  const failure = headers['x-demo-failure'];
  const url = new URL(request.url, 'http://127.0.0.1');
  const alternate = url.pathname.startsWith('/alt/');
  const path = alternate ? url.pathname.slice(4) : url.pathname;
  const send = (data, status = 200) => {
    response.writeHead(status, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify(data));
  };

  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('Vary', 'Origin');
  if (origin && !origins.has(origin))
    return send({ code: 'ORIGIN_DENIED' }, 403);
  if (origin) response.setHeader('Access-Control-Allow-Origin', origin);
  if (method === 'OPTIONS') {
    response.setHeader('Access-Control-Allow-Methods', 'GET, POST');
    response.setHeader(
      'Access-Control-Allow-Headers',
      'Authorization, Content-Type, X-Demo-Failure, X-Demo-Idempotent',
    );
    return response.writeHead(204).end();
  }

  try {
    if (method === 'GET' && path === '/health') return send({ ok: true });
    if (failure === 'offline') throw new ApiError(503, 'OFFLINE');
    const body = method === 'POST' ? await readJson(request) : {};
    if (method === 'POST' && path === '/session') {
      const session = store.open(authorization, body.widgetId);
      return send(
        alternate
          ? {
              user: session.viewerId,
              thread: session.dialogId,
              token: session.token,
            }
          : session,
      );
    }

    const match = /^\/dialogs\/([ab])\/(messages|events|read)$/.exec(path);
    if (!match) throw new ApiError(404, 'UNKNOWN_ROUTE');
    const [, id, action] = match;
    const { viewerId, dialog } = store.access(authorization, id, failure);
    if (method === 'GET' && action === 'messages') {
      const page = dialog.history(viewerId, url.searchParams);
      return send(
        alternate
          ? {
              rows: page.items.reverse().map(alternateRow),
              previous: page.before,
              watermark: page.after,
            }
          : page,
      );
    }
    if (method === 'GET' && action === 'events') {
      const page = dialog.events(viewerId, url.searchParams);
      return send(
        alternate
          ? { updates: page.items.map(alternateRow), next: page.after }
          : page,
      );
    }
    if (method === 'POST' && action === 'messages') {
      if (failure === 'reject') throw new ApiError(503, 'SEND_REJECTED');
      const row = dialog.send(
        viewerId,
        alternate ? body.request_id : body.clientId,
        alternate ? body.content : body.text,
        headers['x-demo-idempotent'] !== 'false',
      );
      if (failure === 'drop') {
        // Start the response before cutting it short. A reset on a reused
        // socket before any headers can trigger a transparent browser replay.
        response.writeHead(200, { 'Content-Type': 'application/json' });
        return response.write('{', () => response.destroy());
      }
      return send(alternate ? { record: alternateRow(row) } : row);
    }
    if (method === 'POST' && action === 'read') {
      dialog.read(viewerId, alternate ? body.message_id : body.messageId);
      return send({ ok: true });
    }
    throw new ApiError(405, 'METHOD_NOT_ALLOWED');
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    const { status, scope, message: code } = error;
    const retryable = status === 503;
    return send(
      alternate
        ? {
            error: {
              target: scope,
              reason: code,
              temporary: retryable,
              rejected: true,
            },
          }
        : { scope, code, retryable, rejected: true },
      status,
    );
  }
}

export async function startApi(port = 4192) {
  const store = createStore();
  const server = createServer((request, response) => {
    handle(request, response, store).catch(() => response.writeHead(500).end());
  });
  server.listen(port, '127.0.0.1');
  await once(server, 'listening');
  return server;
}

if (process.argv[1] === import.meta.filename) {
  await startApi();
  console.log('Demo API listening on http://127.0.0.1:4192');
}
