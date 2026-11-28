// ANA SÜREÇ (main process). Node.js ve tüm Electron API'leri burada.
import { app, BrowserWindow, ipcMain } from 'electron';
import path from 'node:path';

const INDEX_HTML = path.join(import.meta.dirname, 'renderer', 'index.html');
const PRELOAD = path.join(import.meta.dirname, 'preload.cjs');

// Bu satır uçbirime düşer: ana sürecin türü "browser"dır.
console.log(`[ana süreç] process.type = ${process.type}, PID = ${process.pid}`);

let windowCount = 0;

function createWindow() {
  windowCount += 1;
  const win = new BrowserWindow({
    width: 760,
    height: 620,
    title: `Süreç Gözlemcisi — Pencere ${windowCount}`,
    backgroundColor: '#16181d',
    webPreferences: {
      preload: PRELOAD,
      // Electron 45'te bu üç değer zaten varsayılandır (bkz. 4.3).
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
    },
  });
  win.loadFile(INDEX_HTML);
}

// Uygulamanın çalışan bütün süreçlerini sade bir listeye çevirir.
// app.getAppMetrics() Electron'un kendi API'sidir; yalnızca ana süreçte vardır.
function getProcessList() {
  return app.getAppMetrics().map((metric) => ({
    pid: metric.pid,
    type: metric.type, // Browser, Tab, GPU, Utility...
    name: metric.name ?? '',
    cpu: metric.cpu.percentCPUUsage,
    memoryMB: Math.round(metric.memory.workingSetSize / 1024),
  }));
}

app.whenReady().then(() => {
  // İşleyici "süreçleri ver" dediğinde bu fonksiyon çalışır.
  // invoke/handle desenini Bölüm 5'te ayrıntılı göreceğiz.
  ipcMain.handle('processes:list', () => getProcessList());
  ipcMain.handle('window:open', () => {
    createWindow();
  });

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
