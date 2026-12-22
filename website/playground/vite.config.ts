import { resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const root = resolve(import.meta.dirname);

export default defineConfig({
  root,
  plugins: [react()],
  resolve: {
    dedupe: ['react', 'react-dom'],
    alias: [
      {
        find: /^@reglyph\/chats\/styles\.css$/,
        replacement: resolve(import.meta.dirname, '../../styles/styles.scss'),
      },
      {
        find: /^@reglyph\/chats$/,
        replacement: resolve(import.meta.dirname, '../../src/index.ts'),
      },
    ],
  },
  build: {
    rollupOptions: {
      input: [resolve(root, 'index.html'), resolve(root, 'unstyled.html')],
    },
  },
});
