import { app, BrowserWindow, clipboard, ipcMain } from 'electron';
import path from 'node:path';

import type { InvokeChannels } from './shared/types.js';
import { getMemoryUsage, getSystemInfo } from './system-info.js';

// tsc yalnızca .ts dosyalarını dist/ klasörüne çevirir. HTML ve CSS src/renderer
// içinde kalır; main.js dist/ içinde çalıştığı için bir üst klasöre çıkıyoruz.
const INDEX_HTML = path.join(import.meta.dirname, '..', 'src', 'renderer', 'index.html');
const PRELOAD = path.join(import.meta.dirname, 'preload.cjs');
const MEMORY_INTERVAL_MS = 2000;

// ipcMain.handle'ın türlü bir sarmalayıcısı: kanal adı InvokeChannels'ta
// olmalı, işleyici de o kanalın veri türünü döndürmeli.
function handle<K extends keyof InvokeChannels>(channel: K, handler: () => InvokeChannels[K]): void {
  ipcMain.handle(channel, handler);
}

function createWindow(): void {
  const win = new BrowserWindow({
    width: 720,
    height: 600,
    minWidth: 560,
    minHeight: 480,
    title: 'Sistem Bilgisi',
    backgroundColor: '#16181d',
    webPreferences: { preload: PRELOAD },
  });
  win.loadFile(INDEX_HTML);

  const timer = setInterval(() => {
    win.webContents.send('memory:update', getMemoryUsage());
  }, MEMORY_INTERVAL_MS);
  win.on('closed', () => clearInterval(timer));
}

function registerIpcHandlers(): void {
  handle('system:get-info', getSystemInfo);
  handle('memory:get', getMemoryUsage);

  // Sayfadan gelen veri her zaman unknown sayılmalı: türünü biz denetleriz.
  ipcMain.on('clipboard:write-text', (_event, text: unknown) => {
    clipboard.writeText(String(text));
  });
}

app.whenReady().then(() => {
  registerIpcHandlers();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
