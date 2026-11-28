import { defineConfig } from 'vitest/config';

// Birim testleri Electron'u açmadan, düz Node.js ile çalışır. Uçtan uca
// testler (test/e2e) Playwright ile ayrıca çalıştırılır: npm run test:e2e
export default defineConfig({
  test: { environment: 'node', include: ['test/**/*.test.js'] },
});
