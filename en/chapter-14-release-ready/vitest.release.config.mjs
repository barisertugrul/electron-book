import { defineConfig } from 'vitest/config';

// Release tests inspect the packaged app (the out/ folder). "electron-forge
// package" must run first; npm run test:release does both in order.
export default defineConfig({
  test: { environment: 'node', include: ['test/release/**/*.test.js'] },
});
