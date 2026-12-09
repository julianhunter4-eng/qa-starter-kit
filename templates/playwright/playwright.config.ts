import { defineConfig, devices } from '@playwright/test';
import fs from 'fs';
import os from 'os';
import path from 'path';

// macOS 27 privacy protection stops Playwright's Firefox from reading the real
// ~/Library/Application Support/Firefox, so it quits with "Could not find profile folder".
// Give it an empty stand-in home folder on Macs only. Linux CI doesn't need this.
const firefoxHome = path.join(os.tmpdir(), 'pw-firefox-home');
if (process.platform === 'darwin') fs.mkdirSync(firefoxHome, { recursive: true });
const firefoxLaunch = process.platform === 'darwin'
  ? { env: { ...process.env, CFFIXED_USER_HOME: firefoxHome } }
  : {};

/**
 * Read environment variables from file.
 * https://github.com/motdotla/dotenv
 */
// import dotenv from 'dotenv';
// import path from 'path';
// dotenv.config({ path: path.resolve(__dirname, '.env') });

/**
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  testDir: './tests',
  /* Run tests in files in parallel */
  fullyParallel: true,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,
  /* Retry on CI only */
  retries: process.env.CI ? 2 : 0,
  /* Opt out of parallel tests on CI. */
  workers: process.env.CI ? 1 : undefined,
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  reporter: 'html',
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    /* Base URL to use in actions like `await page.goto('')`. */
    // baseURL: 'http://localhost:3000',

    /* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
    trace: 'on-first-retry',
  },

  /* Configure projects for major browsers */
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
      testIgnore: /api\.spec\.ts/,      // UI tests only
    },
    {
      // API tests: no browser at all, just HTTP requests to the local API.
      name: 'api',
      testMatch: /api\.spec\.ts/,
      use: { baseURL: 'http://localhost:3100' },
    },

    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'], launchOptions: firefoxLaunch },
      testIgnore: /api\.spec\.ts/,      // UI tests only
    },
    {
      name: 'webkit',                     // Safari's engine, and every browser on iPhone
      use: { ...devices['Desktop Safari'] },
      testIgnore: /api\.spec\.ts/,      // UI tests only
    },

    /* Test against mobile viewports. */
    // {
    //   name: 'Mobile Chrome',
    //   use: { ...devices['Pixel 5'] },
    // },
    // {
    //   name: 'Mobile Safari',
    //   use: { ...devices['iPhone 12'] },
    // },

    /* Test against branded browsers. */
    // {
    //   name: 'Microsoft Edge',
    //   use: { ...devices['Desktop Edge'], channel: 'msedge' },
    // },
    // {
    //   name: 'Google Chrome',
    //   use: { ...devices['Desktop Chrome'], channel: 'chrome' },
    // },
  ],

  /* Start the local API before the tests, and stop it after. */
  webServer: {
    // Fresh copy of the seed data every run, so each run starts from the same 2 to-dos.
    command: 'cp api/db.seed.json api/db.json && npx json-server api/db.json --port 3100',
    url: 'http://localhost:3100/todos',   // Playwright waits until this answers
    reuseExistingServer: !process.env.CI,
  },
});
