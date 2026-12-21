import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['{src,integration}/**/__tests__/**/*.test.{ts,tsx}'],
    exclude: ['**/*.visual.test.{ts,tsx}', '**/*.e2e.test.{ts,tsx}'],
    setupFiles: './vitest.setup.ts',
    environment: 'jsdom',
    coverage: {
      provider: 'v8',
      include: [
        'src/index.ts',
        'src/widget/**/*.{ts,tsx}',
        'src/components/**/*.{ts,tsx}',
        'integration/reference/**/*.{ts,tsx}',
      ],
      exclude: [
        '**/{__tests__,__stories__}/**',
        '**/*.{test,stories}.{ts,tsx}',
        '**/*.d.ts',
      ],
      thresholds: { lines: 80, branches: 75 },
    },
  },
});
