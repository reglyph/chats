import { parseArgs } from 'node:util';
import { createServer, preview } from 'vite';
import { startApi } from '../examples/api/server.mjs';
import { packagedDemo, plainHtml } from './plain-html.mjs';

const { values } = parseArgs({
  options: {
    'test-widget': { type: 'boolean' },
    'port': { type: 'string', default: '5189' },
    'api-port': { type: 'string', default: '4191' },
  },
});
const test = values['test-widget'];
const port = test ? 4189 : Number(values.port);
const apiPort = test ? 4192 : Number(values['api-port']);
if (![port, apiPort].every((n) => Number.isInteger(n) && n > 0 && n <= 65535))
  throw new Error('Choose ports between 1 and 65535.');
const base = test ? 'http://localhost:4189' : 'http://127.0.0.1:' + port;
const url = 'http://127.0.0.1:' + apiPort;
const configFile = 'vite.playground.config.ts';
const server = {
  host: '127.0.0.1',
  port,
  strictPort: true,
};
const define = { 'import.meta.env.VITE_API_URL': JSON.stringify(url) };
const script = test ? await packagedDemo({ configFile, define }) : undefined;
const plugins = [await plainHtml(url, script)];
const api = await startApi(apiPort, base);
try {
  const app = test
    ? await preview({ configFile, plugins, preview: server })
    : await createServer({ configFile, plugins, server, define });
  app.httpServer.once('close', () => api.close());
  if (!test) await app.listen();
  console.log('HTML     ' + base + '/plain-html/');
  console.log('Guest    ' + base + '/plain-html/manual.html');
  console.log('Visitor  ' + base + '/?view=http&identity=visitor');
  console.log(
    'Agent    ' + base + '/?view=http&identity=agent&format=alternate',
  );
} catch (error) {
  api.close();
  throw error;
}
