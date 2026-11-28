// MAIN PROCESS. Node.js and all Electron APIs live here.
import { app, BrowserWindow, ipcMain } from 'electron';
import path from 'node:path';

const INDEX_HTML = path.join(import.meta.dirname, 'renderer', 'index.html');
const PRELOAD = path.join(import.meta.dirname, 'preload.cjs');

// This line goes to the terminal: the main process type is "browser".
console.log(`[main process] process.type = ${process.type}, PID = ${process.pid}`);

let windowCount = 0;

function createWindow() {
  windowCount += 1;
  const win = new BrowserWindow({
    width: 760,
    height: 620,
    title: `Process Viewer — Window ${windowCount}`,
    backgroundColor: '#16181d',
    webPreferences: {
      preload: PRELOAD,
      // In Electron 45 these three values are already the defaults (see 4.3).
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
    },
  });
  win.loadFile(INDEX_HTML);
}

// Turns all running processes of the app into a simple list.
// app.getAppMetrics() is Electron's own API; it exists only in the main process.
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
  // This function runs when the renderer asks for the processes.
  // We will cover the invoke/handle pattern in detail in Chapter 5.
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
