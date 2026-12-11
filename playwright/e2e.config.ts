import { defineConfig } from '@playwright/test';

const baseURL = 'http://localhost:4189';

export default defineConfig({
  testDir: './e2e',
  forbidOnly: !!process.env.CI,
  outputDir: './test-results-e2e',
  reporter: [
    ['list'],
    ['html', { outputFolder: './report-e2e', open: 'never' }],
  ],
  webServer: [
    {
      cwd: process.cwd(),
      command: 'node examples/api/server.mjs',
      url: 'http://127.0.0.1:4192/health',
    },
    {
      cwd: process.cwd(),
      command:
        'npm run build:playground && npm run preview:playground -- --host 127.0.0.1 --port 4189 --strictPort',
      url: baseURL,
    },
  ],
  use: {
    baseURL,
    trace: 'retain-on-failure',
    locale: 'en-US',
    timezoneId: 'UTC',
  },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'firefox', use: { browserName: 'firefox' } },
    { name: 'webkit', use: { browserName: 'webkit' } },
  ],
});
