import {
  defineConfig,
  devices,
  PlaywrightTestConfig,
} from '@playwright/experimental-ct-react';
import { resolve } from 'node:path';

const reporter: PlaywrightTestConfig['reporter'] = [];

reporter.push(
  ['list'],
  [
    'html',
    {
      open: 'never',
      outputFolder: resolve(
        './playwright',
        process.env.IS_DOCKER ? 'report-docker' : 'report',
      ),
    },
  ],
);

/**
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  outputDir: resolve('./playwright', 'test-results'),
  testDir: resolve('.', 'src'),
  testMatch: '**/__tests__/*.visual.test.tsx',

  updateSnapshots: 'none',
  expect: { toHaveScreenshot: { animations: 'disabled' } },
  snapshotPathTemplate:
    '{testDir}/{testFileDir}/../__snapshots__/{arg}{-projectName}{-platform}{ext}',
  timeout: 10 * 1000,
  /* Run tests in files in parallel */
  fullyParallel: true,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,
  /* Retry on CI only */
  retries: process.env.CI ? 2 : 0,
  /* Opt out of parallel tests on CI. */
  workers: process.env.CI ? 1 : undefined,
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  reporter,
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    testIdAttribute: 'data-testid',
    trace: 'retain-on-failure',
    headless: true,
    // Playwright clears outputDir before building. Nested Sass imports can
    // otherwise change without invalidating the CT bundle between runs.
    ctTemplateDir: 'components',
    ctCacheDir: 'test-results/.ct-build',
    screenshot: 'only-on-failure',
    timezoneId: 'UTC',
    locale: 'en-US',
  },

  /* Configure projects for major browsers */
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },

    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },

    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },
  ],
});
