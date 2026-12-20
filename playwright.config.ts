import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 45_000,
  use: {
    baseURL: 'http://127.0.0.1:3000',
    headless: true,
    channel: process.env.PW_USE_BUNDLED ? undefined : 'chrome',
  },
  webServer: {
    command: 'node node_modules/next/dist/bin/next start -p 3000',
    url: 'http://127.0.0.1:3000',
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
