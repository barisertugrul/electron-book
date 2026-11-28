import { defineConfig } from '@playwright/test';

// End-to-end tests open the real app. It must first be built with
// "electron-forge package" (npm run test:e2e does this itself).
export default defineConfig({
  testDir: 'test/e2e',
  timeout: 60_000,
  workers: 1, // Run the tests one by one: each opens its own Electron
  reporter: 'list',
});
