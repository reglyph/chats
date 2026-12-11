import { createServer } from 'vite';
import { startApi } from '../examples/api/server.mjs';

const api = await startApi(4191);
try {
  const app = await createServer({
    configFile: 'vite.playground.config.ts',
    server: { host: '127.0.0.1', port: 5189, strictPort: true },
    define: {
      'import.meta.env.VITE_API_URL': JSON.stringify('http://127.0.0.1:4191'),
    },
  });
  app.httpServer.once('close', () => api.close());
  await app.listen();
  console.log('Visitor  http://127.0.0.1:5189/?view=http&identity=visitor');
  console.log(
    'Agent    http://127.0.0.1:5189/?view=http&identity=agent&format=alternate',
  );
} catch (error) {
  api.close();
  throw error;
}
