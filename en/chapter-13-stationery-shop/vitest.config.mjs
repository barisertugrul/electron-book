import { defineConfig } from 'vitest/config';

// Unit tests run in plain Node.js, without opening Electron. End-to-end
// tests (test/e2e) run separately with Playwright: npm run test:e2e
export default defineConfig({
  test: { environment: 'node', include: ['test/**/*.test.js'] },
});
