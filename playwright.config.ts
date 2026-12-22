import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end checks in a real browser.
 *
 * - Locally and in CI they run against a production build (`vite preview`).
 * - Set BASE_URL to check a deployed site instead, e.g.
 *   BASE_URL=https://pocketarcade.link/ npm run e2e
 * - Set PW_CHROME to use an installed Chrome instead of Playwright's browser.
 */
const remote = process.env.BASE_URL;
const port = 4173;
const launchOptions = process.env.PW_CHROME ? { executablePath: process.env.PW_CHROME } : {};

export default defineConfig({
  testDir: 'tests/e2e',
  testMatch: '**/*.e2e.ts',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // The live site goes over the internet, where a page now and then loads slowly: give it a second retry.
  retries: process.env.CI ? (remote ? 2 : 1) : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  timeout: remote ? 60_000 : 45_000,
  use: {
    baseURL: remote ?? `http://localhost:${port}/`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    launchOptions,
  },
  projects: [
    { name: 'phone', use: { ...devices['Pixel 7'], launchOptions } },
    { name: 'desktop', use: { ...devices['Desktop Chrome'], launchOptions } },
  ],
  webServer: remote
    ? undefined
    : {
        command: `npx vite preview --port ${port} --strictPort`,
        port,
        reuseExistingServer: !process.env.CI,
      },
});
