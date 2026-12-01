import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './widget',
  forbidOnly: !!process.env.CI,
  outputDir: './test-results-widget',
  reporter: [
    ['list'],
    ['html', { outputFolder: './report-widget', open: 'never' }],
  ],
  use: { trace: 'retain-on-failure' },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'firefox', use: { browserName: 'firefox' } },
    { name: 'webkit', use: { browserName: 'webkit' } },
  ],
});
