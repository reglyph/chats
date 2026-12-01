import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { version } from './package.json';

export default defineConfig({
  plugins: [react()],
  define: {
    'process.env.NODE_ENV': JSON.stringify('production'),
    '__REGLYPH_WIDGET_VERSION__': JSON.stringify(version),
  },
  build: {
    // The ESM build owns dist cleanup. This entry brings its own React and CSS.
    emptyOutDir: false,
    lib: {
      entry: 'src/widget/index.tsx',
      formats: ['iife'],
      name: 'ReglyphWidget',
      fileName: () => 'widget.js',
    },
  },
});
