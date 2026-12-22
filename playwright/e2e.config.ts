import { defineConfig } from '@playwright/test';

const baseURL = 'http://localhost:4187';

export default defineConfig({
  testDir: './e2e',
  forbidOnly: !!process.env.CI,
  outputDir: './test-results-e2e',
  reporter: [
    ['list'],
    ['html', { outputFolder: './report-e2e', open: 'never' }],
  ],
  webServer: {
    cwd: process.cwd(),
    command:
      'npm --prefix website run build:playground && node scripts/preview-docs.mjs',
    url: baseURL,
  },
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
