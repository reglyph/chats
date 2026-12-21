import { copyFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

// Build with the same Vite version as the library's React plugin.
process.chdir(resolve(import.meta.dirname, '../..'));
const { build } = createRequire(resolve('package.json'))('vite');
const output = resolve('website/public/demos');

await build({
  configFile: 'vite.playground.config.ts',
  base: './',
  // The static site has no API. Keep the editor and source viewer intact.
  resolve: {
    alias: [
      {
        find: /^\.\/HttpDemo$/,
        replacement: resolve('website/src/components/HttpInstructions.tsx'),
      },
    ],
  },
  build: { outDir: resolve(output, 'playground'), emptyOutDir: true },
});

await copyFile(
  'src/components/Image/__stories__/landscape.svg',
  resolve(output, 'landscape.svg'),
);

await build({
  configFile: 'vite.widget.config.ts',
  build: { outDir: resolve(output, 'widget'), emptyOutDir: true },
});

const { writeNotices } = await import('../../scripts/package/notices.mjs');
writeNotices(resolve(output, 'widget'));

await copyFile(
  'website/src/examples/widget.html',
  resolve(output, 'widget/index.html'),
);
