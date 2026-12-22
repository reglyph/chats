import { resolve } from 'node:path';
import { createRequire } from 'node:module';
const root = resolve(import.meta.dirname, '../..');
const { build } = createRequire(resolve(root, 'package.json'))('vite');
await build({
  configFile: resolve(root, 'website/playground/vite.config.ts'),
  base: './',
  build: {
    outDir: resolve(root, 'website/public/demos/playground'),
    emptyOutDir: true,
  },
});
