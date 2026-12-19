import { defineConfig } from '@playwright/test';

// This opt-in suite uses the separate reglyph/landing checkout running npm run demo.
export default defineConfig({
  testDir: './landing',
  forbidOnly: !!process.env.CI,
  outputDir: './test-results-landing',
  reporter: [
    ['list'],
    ['html', { outputFolder: './report-landing', open: 'never' }],
  ],
  use: {
    baseURL: 'http://127.0.0.1:5188',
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
