import { app, BrowserWindow, ipcMain, net, protocol, session, shell } from 'electron';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import {
  APP_ORIGIN,
  APP_SCHEME,
  isAppUrl,
  isSafeExternalUrl,
  resolveAppFile,
} from './security.js';

const RENDERER_DIR = path.join(import.meta.dirname, 'renderer');
const PRELOAD = path.join(import.meta.dirname, 'preload.cjs');

// --- 6.6 Custom protocol ---------------------------------------------------
// We register the app:// scheme as a "standard and secure" web address.
// This call must be made BEFORE the app is ready.
protocol.registerSchemesAsPrivileged([
  {
    scheme: APP_SCHEME,
    privileges: { standard: true, secure: true, supportFetchAPI: true },
  },
]);

function registerAppProtocol() {
  protocol.handle(APP_SCHEME, async (request) => {
    const filePath = resolveAppFile(RENDERER_DIR, request.url);
    if (!filePath) {
      // A request trying to escape the page folder
      return new Response('Forbidden', { status: 403 });
    }
    try {
      return await net.fetch(pathToFileURL(filePath).href);
    } catch {
      return new Response('Not found', { status: 404 });
    }
  });
}

// --- 6.4 Validating the sender ---------------------------------------------
function isTrustedSender(event) {
  return isAppUrl(event.senderFrame?.url ?? '');
}

// A version of ipcMain.handle that checks the sender.
function handle(channel, listener) {
  ipcMain.handle(channel, (event, ...args) => {
    if (!isTrustedSender(event)) {
      throw new Error(`Untrusted sender: ${channel}`);
    }
    return listener(...args);
  });
}

function registerIpcHandlers() {
  handle('app:get-info', () => ({
    name: app.getName(),
    version: app.getVersion(),
    electron: process.versions.electron,
  }));

  // When the renderer wants to open a link in the browser. The address is
  // untrusted input: it is not opened unless it passes the allowlist.
  handle('link:open-external', async (url) => {
    if (!isSafeExternalUrl(String(url))) return false;
    await shell.openExternal(String(url));
    return true;
  });
}

// --- 6.5 Limiting navigation and new windows --------------------------------
// Applies the same rules to EVERY web content created in the app
// (including windows added later).
app.on('web-contents-created', (_event, contents) => {
  // The page cannot leave our own address.
  contents.on('will-navigate', (event, url) => {
    if (!isAppUrl(url)) event.preventDefault();
  });

  // window.open and target="_blank" links cannot open new windows.
  // A safe external address opens in the user's browser.
  contents.setWindowOpenHandler(({ url }) => {
    if (isSafeExternalUrl(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
});

function createWindow() {
  const win = new BrowserWindow({
    width: 760,
    height: 600,
    title: 'Secure Template',
    backgroundColor: '#16181d',
    webPreferences: {
      preload: PRELOAD,
      // 6.2: These three values are already the defaults in Electron 45. We
      // write them out in the template so an accidental change stands out.
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      // Already true by default; never turn it off.
      webSecurity: true,
    },
  });
  win.loadURL(`${APP_ORIGIN}/index.html`);
}

app.whenReady().then(() => {
  // Deny the page's permission requests (camera, microphone, location,
  // notifications...) by default. Grant them one by one if needed.
  session.defaultSession.setPermissionRequestHandler((_contents, _permission, callback) => {
    callback(false);
  });

  registerAppProtocol();
  registerIpcHandlers();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
