import { app, BrowserWindow, clipboard, ipcMain } from 'electron';
import path from 'node:path';

import { getMemoryUsage, getSystemInfo } from './system-info.js';

const INDEX_HTML = path.join(import.meta.dirname, 'renderer', 'index.html');
const PRELOAD = path.join(import.meta.dirname, 'preload.cjs');
const MEMORY_INTERVAL_MS = 2000;

function createWindow() {
  const win = new BrowserWindow({
    width: 720,
    height: 600,
    minWidth: 560,
    minHeight: 480,
    title: 'Sistem Bilgisi',
    backgroundColor: '#16181d',
    webPreferences: {
      preload: PRELOAD,
    },
  });
  win.loadFile(INDEX_HTML);

  // Desen 3 — ana süreçten işleyiciye: her iki saniyede bir bellek
  // kullanımını bu pencereye gönder.
  const timer = setInterval(() => {
    win.webContents.send('memory:update', getMemoryUsage());
  }, MEMORY_INTERVAL_MS);

  // Pencere kapanınca zamanlayıcıyı durdur; yoksa kapanmış bir pencereye
  // mesaj göndermeye çalışırız.
  win.on('closed', () => clearInterval(timer));
}

function registerIpcHandlers() {
  // Desen 2 — istek-yanıt: işleyici sorar, ana süreç cevap verir.
  ipcMain.handle('system:get-info', () => getSystemInfo());
  ipcMain.handle('memory:get', () => getMemoryUsage());

  // Desen 1 — tek yönlü: işleyici "panoya kopyala" der, cevap beklemez.
  ipcMain.on('clipboard:write-text', (_event, text) => {
    clipboard.writeText(String(text));
  });

  // 5.6'daki deney: hangi değerler IPC'den geçer, hangileri değişir?
  ipcMain.handle('demo:clone-test', () => ({
    text: 'merhaba',
    number: 42,
    date: new Date(2026, 10, 28),
    list: [1, 2, 3],
    map: new Map([['elma', 3]]),
    set: new Set(['a', 'b']),
    error: new Error('örnek hata'),
    point: new Point(3, 4), // Bir sınıfın örneği
  }));
}

// Deney için küçük bir sınıf.
class Point {
  constructor(x, y) {
    this.x = x;
    this.y = y;
  }

  length() {
    return Math.hypot(this.x, this.y);
  }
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
