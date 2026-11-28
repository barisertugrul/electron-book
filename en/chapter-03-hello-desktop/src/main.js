// Main process: the app's entry point (the "main" field in package.json).
import { app, BrowserWindow } from 'electron';
import path from 'node:path';

const INDEX_HTML = path.join(import.meta.dirname, 'renderer', 'index.html');
const ICON = path.join(import.meta.dirname, '..', 'assets', 'icon.png');

// A small helper that writes to the terminal with the time. We will use it
// to see the order in which events arrive.
function log(message) {
  const time = new Date().toLocaleTimeString('en-US');
  console.log(`[${time}] ${message}`);
}

function createWindow() {
  const mainWindow = new BrowserWindow({
    width: 800,
    height: 560,
    minWidth: 480, // The user cannot make the window smaller than this.
    minHeight: 360,
    title: 'Hello Desktop',
    icon: ICON, // Window and taskbar icon on Windows and Linux
    backgroundColor: '#1e2a3a', // Color shown until the page is drawn
    show: false, // We will show it when the page is ready (see ready-to-show).
  });

  // We tell the page which operating system we run on with a query
  // added to the end of the address (?platform=win32).
  mainWindow.loadFile(INDEX_HTML, {
    query: { platform: process.platform },
  });

  // Show the window when the page is ready to be drawn for the first time.
  mainWindow.once('ready-to-show', () => {
    log('ready-to-show: page ready, showing the window');
    mainWindow.show();
  });

  mainWindow.on('closed', () => {
    log('closed: window closed');
  });
}

// Lifecycle events, in the order they arrive:

app.on('ready', () => {
  log('ready: Electron is ready');
});

// whenReady is the Promise-returning form of the "ready" event (Cornerstone 4).
app.whenReady().then(() => {
  log(`whenReady: opening the window (${process.platform})`);
  createWindow();

  // macOS: when the Dock icon is clicked and no window is open, open a new one.
  app.on('activate', () => {
    log('activate');
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

// When the last window closes. On macOS the app stays open in the Dock;
// on Windows and Linux we quit.
app.on('window-all-closed', () => {
  log('window-all-closed: all windows closed');
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', () => {
  log('before-quit: quitting starts');
});

app.on('will-quit', () => {
  log('will-quit: time for final cleanup');
});

app.on('quit', (_event, exitCode) => {
  log(`quit: the app has quit (exit code ${exitCode})`);
});
