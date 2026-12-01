import { defineConfig } from 'vitest/config';

// Yayın testleri paketlenmiş uygulamayı (out/ klasörü) inceler. Önce
// "electron-forge package" çalışmalıdır; npm run test:release ikisini sırayla yapar.
export default defineConfig({
  test: { environment: 'node', include: ['test/release/**/*.test.js'] },
});
