import { createServer } from 'node:http';
import { once } from 'node:events';
import { ApiError, createStore } from './store.mjs';
import { filePolicy } from './filePolicy.mjs';
import { readUpload } from './upload.mjs';

const defaultOrigins = [
  'http://127.0.0.1:5189',
  'http://127.0.0.1:5188',
  'http://127.0.0.1:5173',
  'http://localhost:4189',
];

function alternateDialog(dialog) {
  return {
    thread: dialog.id,
    label: dialog.title,
    presence: dialog.status,
    snippet: dialog.preview,
    timestamp: dialog.updatedAt && Date.parse(dialog.updatedAt),
    unread: dialog.unreadCount,
  };
}

function alternateAsset(file) {
  return {
    key: file.id,
    category: file.kind,
    label: file.name,
    bytes: file.size,
    href: `attachments/${file.id}`,
  };
}

function alternateRow(row) {
  const { attachment, replyTo } = row;
  return {
    message_id: row.id,
    request_id: row.clientId,
    position: row.seq,
    revision: row.version,
    author: row.senderId,
    content: row.body,
    timestamp: Date.parse(row.createdAt),
    receipt: { sent: 1, delivered: 2, seen: 3 }[row.delivery],
    deleted: row.unavailable,
    asset: attachment && alternateAsset(attachment),
    assets: row.attachments?.map(alternateAsset),
    reference: replyTo && {
      key: replyTo.id,
      label: replyTo.author,
      snippet: replyTo.excerpt,
      hidden: replyTo.state === 'unavailable',
    },
  };
}

async function readBody(request, limit) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size <= limit) chunks.push(chunk);
  }
  if (size > limit) throw new ApiError(413, 'REQUEST_TOO_LARGE');
  return Buffer.concat(chunks);
}

async function readJson(request) {
  const data = await readBody(request, 32768);
  try {
    const body = JSON.parse(data.toString('utf8'));
    if (body && typeof body === 'object') return body;
  } catch {
    // Keep parser details and user data out of error responses.
  }
  throw new ApiError(400, 'INVALID_JSON');
}

async function handle(request, response, store, origins) {
  const { method, headers } = request;
  const { origin, authorization } = headers;
  const failure = headers['x-demo-failure'];
  const url = new URL(request.url, 'http://127.0.0.1');
  const alternate = url.pathname.startsWith('/alt/');
  const standalone = url.pathname.startsWith('/support/');
  const path = standalone
    ? url.pathname.slice('/support'.length)
    : alternate
      ? url.pathname.slice(4)
      : url.pathname;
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
    response.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE');
    response.setHeader(
      'Access-Control-Allow-Headers',
      'Authorization, Content-Type, X-Demo-Failure, X-Demo-Idempotent',
    );
    return response.writeHead(204).end();
  }

  try {
    if (method === 'GET' && path === '/health') return send({ ok: true });
    if (failure === 'offline') throw new ApiError(503, 'OFFLINE');
    if (method === 'POST' && path === '/session') {
      const body = await readJson(request);
      // Only the local single-tag example bootstraps a synthetic visitor.
      const session = store.open(
        standalone ? 'Bearer demo-visitor' : authorization,
        body.widgetId,
      );
      return send(
        alternate
          ? {
              user: session.viewerId,
              thread: session.dialogId,
              token: session.token,
              limits: {
                types: filePolicy.accept,
                bytes: filePolicy.maxBytes,
                count: filePolicy.maxFiles,
              },
            }
          : { ...session, filePolicy },
      );
    }

    if (method === 'GET' && path === '/dialogs') {
      const items = store.dialogs(authorization, failure);
      return send(
        alternate ? { threads: items.map(alternateDialog) } : { items },
      );
    }

    const match =
      /^\/dialogs\/([ab])\/(messages|events|read|attachments)(?:\/([\w-]+))?$/.exec(
        path,
      );
    if (!match) throw new ApiError(404, 'UNKNOWN_ROUTE');
    const [, id, action, resourceId] = match;
    const body =
      method === 'POST' && action !== 'attachments'
        ? await readJson(request)
        : {};
    const { viewerId, dialog } = store.access(authorization, id, failure);
    if (resourceId) {
      if (method === 'DELETE' && action === 'messages') {
        dialog.deleteMessage(viewerId, resourceId);
        return send({ ok: true });
      }
      if (method === 'GET' && action === 'attachments') {
        if (failure === 'resource')
          throw new ApiError(403, 'ATTACHMENT_UNAVAILABLE', 'resource');
        const { type, data } = dialog.download(viewerId, resourceId);
        response.writeHead(200, {
          'Content-Type': type,
          'Content-Length': data.length,
          'Content-Disposition': 'attachment',
          'X-Content-Type-Options': 'nosniff',
        });
        return response.end(data);
      }
      throw new ApiError(405, 'METHOD_NOT_ALLOWED');
    }
    if (method === 'POST' && action === 'attachments') {
      // Allow 8 KiB for the multipart framing and headers.
      const bytes = await readBody(request, filePolicy.maxBytes + 8192);
      if (failure === 'upload') throw new ApiError(503, 'UPLOAD_REJECTED');
      const file = await readUpload(
        bytes,
        headers['content-type'],
        alternate ? 'asset' : 'file',
      );
      // The session could have expired while receiving the file.
      store.access(authorization, id);
      const attachment = dialog.upload(viewerId, file);
      return send(
        alternate ? { asset: alternateAsset(attachment) } : attachment,
      );
    }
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
        alternate
          ? {
              clientId: body.request_id,
              text: body.content,
              attachmentId: body.asset_key,
              attachmentIds: body.asset_keys,
              replyToId: body.reference_key,
            }
          : body,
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

export async function startApi(port = 4192, demoOrigin) {
  const origins = new Set(defaultOrigins);
  if (demoOrigin) origins.add(demoOrigin);
  const store = createStore();
  const server = createServer((request, response) => {
    handle(request, response, store, origins).catch(() =>
      response.writeHead(500).end(),
    );
  });
  server.listen(port, '127.0.0.1');
  await once(server, 'listening');
  return server;
}

if (process.argv[1] === import.meta.filename) {
  await startApi();
  console.log('Demo API listening on http://127.0.0.1:4192');
}
