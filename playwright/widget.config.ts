import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './widget',
  forbidOnly: !!process.env.CI,
  outputDir: './test-results-widget',
  reporter: [
    ['list'],
    ['html', { outputFolder: './report-widget', open: 'never' }],
  ],
  webServer: {
    cwd: process.cwd(),
    command: 'node scripts/demo.mjs --test-widget',
    url: 'http://localhost:4189/plain-html/',
  },
  use: {
    baseURL: 'http://localhost:4189',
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
