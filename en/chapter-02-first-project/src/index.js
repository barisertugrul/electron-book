// Main process: the app's entry point. We converted the CommonJS file that
// Forge generated into an ES module (see 2.6).
import { app, BrowserWindow } from 'electron';
import path from 'node:path';
import started from 'electron-squirrel-startup';

// On Windows, creates and removes desktop shortcuts during install and
// uninstall. Once that is done, the app does not need to open.
if (started) {
  app.quit();
}

const createWindow = () => {
  // Create the browser window.
  const mainWindow = new BrowserWindow({
    width: 800,
    height: 600,
    webPreferences: {
      preload: path.join(import.meta.dirname, 'preload.cjs'),
    },
  });

  // Load the app's index.html page.
  mainWindow.loadFile(path.join(import.meta.dirname, 'index.html'));

  // To open the Developer Tools, remove the // at the start of this line.
  // mainWindow.webContents.openDevTools();
};

// This function is called when Electron is ready. Some APIs can only be
// used after this point; creating windows is one of them.
app.whenReady().then(() => {
  createWindow();

  // On macOS it is customary to open a new window when the Dock icon is
  // clicked and no windows are open.
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

// Quit when all windows are closed. On macOS, apps stay open until the
// user quits with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
