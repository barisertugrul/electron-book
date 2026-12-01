import { app, BrowserWindow, clipboard, ipcMain } from 'electron';
import path from 'node:path';

import type { InvokeChannels } from './shared/types.js';
import { getMemoryUsage, getSystemInfo } from './system-info.js';

// tsc only compiles .ts files into dist/. HTML and CSS stay in src/renderer;
// main.js runs inside dist/, so we go up one folder.
const INDEX_HTML = path.join(import.meta.dirname, '..', 'src', 'renderer', 'index.html');
const PRELOAD = path.join(import.meta.dirname, 'preload.cjs');
const MEMORY_INTERVAL_MS = 2000;

// A typed wrapper around ipcMain.handle: the channel name must be in
// InvokeChannels and the handler must return that channel's data type.
function handle<K extends keyof InvokeChannels>(channel: K, handler: () => InvokeChannels[K]): void {
  ipcMain.handle(channel, handler);
}

function createWindow(): void {
  const win = new BrowserWindow({
    width: 720,
    height: 600,
    minWidth: 560,
    minHeight: 480,
    title: 'System Info',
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

  // Data from the page should always count as unknown: we check its type ourselves.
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
