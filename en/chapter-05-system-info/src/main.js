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
    title: 'System Info',
    backgroundColor: '#16181d',
    webPreferences: {
      preload: PRELOAD,
    },
  });
  win.loadFile(INDEX_HTML);

  // Pattern 3 — main to renderer: send the memory usage to this window
  // every two seconds.
  const timer = setInterval(() => {
    win.webContents.send('memory:update', getMemoryUsage());
  }, MEMORY_INTERVAL_MS);

  // Stop the timer when the window closes; otherwise we would try to send
  // messages to a closed window.
  win.on('closed', () => clearInterval(timer));
}

function registerIpcHandlers() {
  // Pattern 2 — request/response: the renderer asks, the main process answers.
  ipcMain.handle('system:get-info', () => getSystemInfo());
  ipcMain.handle('memory:get', () => getMemoryUsage());

  // Pattern 1 — one-way: the renderer says "copy to clipboard" and expects no answer.
  ipcMain.on('clipboard:write-text', (_event, text) => {
    clipboard.writeText(String(text));
  });

  // The experiment from 5.6: which values pass through IPC, and which change?
  ipcMain.handle('demo:clone-test', () => ({
    text: 'hello',
    number: 42,
    date: new Date(2026, 10, 28),
    list: [1, 2, 3],
    map: new Map([['apple', 3]]),
    set: new Set(['a', 'b']),
    error: new Error('sample error'),
    point: new Point(3, 4), // An instance of a class
  }));
}

// A small class for the experiment.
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
