import { preview } from 'vite';
await preview({
  configFile: false,
  root: 'website/public/demos/playground',
  build: { outDir: '.' },
  preview: { host: '127.0.0.1', port: 4187, strictPort: true },
});
