import { defineConfig } from '@playwright/test';

// Uçtan uca testler gerçek uygulamayı açar. Önce "electron-forge package"
// ile derlenmiş olmalıdır (npm run test:e2e bunu kendisi yapar).
export default defineConfig({
  testDir: 'test/e2e',
  timeout: 60_000,
  workers: 1, // Testler sırayla çalışsın: her biri ayrı bir Electron açar
  reporter: 'list',
});
