import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { basename } from 'node:path';
import { Store } from '@tanstack/store';
import { build } from 'esbuild';
import { WebSocket, WebSocketServer } from 'ws';

const port = Number(process.argv[2] ?? 4192);
let origin;
const people = { customer: 'Maya Chen', agent: 'Alex Reed' };
const history = new Store([]);

function save(role, draft, operationId) {
  const { text, replyToId } = draft ?? {};
  if (typeof text !== 'string' || !text.trim() || text.length > 2000)
    throw new Error('Write a message of up to 2,000 characters.');
  // Replaying the same operation returns its first receipt without a second broadcast.
  const previous =
    operationId &&
    history.state.find(
      (row) => row.author.id === role && row.operationId === operationId,
    );
  if (previous) {
    if (previous.text !== text || previous.replyTo?.id !== replyToId)
      throw new Error('Operation ID reused for a different message.');
    return { id: previous.id, createdAt: previous.createdAt };
  }
  const original = history.state.find((row) => row.id === replyToId);
  if (replyToId !== undefined && !original)
    throw new Error('Original message unavailable.');

  const row = {
    operationId,
    id: randomUUID(),
    createdAt: new Date().toISOString(),
    author: { id: role, name: people[role] },
    text,
    replyTo: original && {
      id: original.id,
      state: 'available',
      author: original.author.name,
      excerpt: Array.from(original.text).slice(0, 140).join(''),
    },
  };
  history.setState((rows) => [...rows.slice(-199), row]);
  return { id: row.id, createdAt: row.createdAt };
}

save('customer', { text: 'Can I pick up order #4821 after work?' });
save('agent', { text: 'Yes, we’re open until 7 pm. What time works for you?' });

function forViewer({ operationId, ...row }, role) {
  return { ...row, type: row.author.id === role ? 'outgoing' : 'incoming' };
}

const sockets = new WebSocketServer({ noServer: true, maxPayload: 32768 });
history.subscribe(({ currentVal }) => {
  const row = currentVal.at(-1);
  for (const peer of sockets.clients) {
    if (peer.readyState === WebSocket.OPEN && peer.subscribed)
      peer.send(
        JSON.stringify({
          event: 'message',
          row: forViewer(row, peer.role),
          operationId:
            peer.role === row.author.id ? row.operationId : undefined,
        }),
      );
  }
});

sockets.on('connection', (ws, role) => {
  ws.role = role;
  ws.on('error', () => ws.terminate());
  ws.on('message', (raw) => {
    let seq;
    try {
      const request = JSON.parse(raw.toString());
      seq = request.seq;
      if (!Number.isSafeInteger(seq)) throw new Error('Invalid request ID.');
      let result;
      if (request.action === 'history') {
        ws.subscribed = true;
        result = history.state.map((row) => forViewer(row, role));
      } else if (request.action === 'send') {
        const { operationId } = request;
        if (
          typeof operationId !== 'string' ||
          !operationId ||
          operationId.length > 128
        )
          throw new Error('Invalid operation ID.');
        result = save(role, request.draft, operationId);
      } else {
        throw new Error('Unknown action.');
      }
      ws.send(JSON.stringify({ seq, result }));
    } catch (error) {
      ws.send(JSON.stringify({ seq, error: error.message }));
    }
  });
});

// Serve only the built example on loopback. The two roles are synthetic.
const bundle = await build({
  absWorkingDir: import.meta.dirname,
  entryPoints: ['main.tsx'],
  outdir: 'dist',
  bundle: true,
  write: false,
  jsx: 'automatic',
  // The linked checkout also has React installed for its own tests.
  alias: {
    'react': './node_modules/react',
    'react-dom': './node_modules/react-dom',
  },
  define: { 'process.env.NODE_ENV': '"production"' },
});
const files = new Map([
  ['/', ['text/html', await readFile(new URL('index.html', import.meta.url))]],
]);
for (const file of bundle.outputFiles)
  files.set('/' + basename(file.path), [
    file.path.endsWith('.css') ? 'text/css' : 'text/javascript',
    file.contents,
  ]);

// The README uses one same-origin POST. Both transports share save() and
// broadcast to the same agents. The HTTP example has no automatic retries.
async function postMessage(request, response) {
  function json(status, data) {
    response.writeHead(status, {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    });
    response.end(JSON.stringify(data));
  }
  if (request.headers.origin !== origin)
    return json(403, { error: 'Use the local demo.' });
  if (request.headers['content-type']?.split(';')[0] !== 'application/json')
    return json(415, { error: 'Send a JSON draft.' });
  try {
    let payload = '';
    request.setEncoding('utf8');
    for await (const chunk of request) {
      payload += chunk;
      if (payload.length > 32768)
        return json(413, { error: 'Draft too large.' });
    }
    const draft = JSON.parse(payload);
    save('customer', draft);
    json(201, forViewer(history.state.at(-1), 'customer'));
  } catch (error) {
    json(400, { error: error.message });
  }
}

const server = createServer((request, response) => {
  const path = request.url.split('?')[0];
  if (path === '/api/messages' && request.method === 'POST')
    return void postMessage(request, response);
  const asset = files.get(path === '/quick' ? '/' : path);
  if (!asset || request.method !== 'GET') return response.writeHead(404).end();
  response.writeHead(200, {
    'Content-Type': asset[0] + '; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  response.end(asset[1]);
});
server.on('upgrade', (request, socket, head) => {
  const role = request.url.match(/^\/ws\/(customer|agent)$/)?.[1];
  if (!role || request.headers.origin !== origin) return socket.destroy();
  sockets.handleUpgrade(request, socket, head, (ws) =>
    sockets.emit('connection', ws, role),
  );
});
server.listen(port, '127.0.0.1', () => {
  origin = 'http://127.0.0.1:' + server.address().port;
  console.log('Chat demo at', origin);
});
