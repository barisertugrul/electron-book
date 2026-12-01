import { defineConfig } from 'vitest/config';

// Birim testleri Electron'u açmadan, düz Node.js ile çalışır. Uçtan uca
// testler (test/e2e) Playwright ile ayrıca çalıştırılır: npm run test:e2e
// Yayın testleri (test/release) paketi inceler: npm run test:release
export default defineConfig({
  test: { environment: 'node', include: ['test/*.test.js'] },
});
