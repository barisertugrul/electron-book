// window.js — Creating windows and loading the page (as in Chapter 12).

import { BrowserWindow, app, nativeTheme } from 'electron';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const DEV_SERVER_URL = MAIN_WINDOW_VITE_DEV_SERVER_URL;
const PAGE_FILE = path.join(__dirname, `../renderer/${MAIN_WINDOW_VITE_NAME}/index.html`);
const PRELOAD = path.join(__dirname, 'preload.cjs');
// In the packaged app the Vite plugin only packs the .vite folder; the
// extraResource entry in forge.config.mjs copies the icon into resources.
const ICON = app.isPackaged
  ? path.join(process.resourcesPath, 'icon.png')
  : path.join(app.getAppPath(), 'assets', 'icon.png');

export const PAGE_URL = DEV_SERVER_URL ? new URL(DEV_SERVER_URL).href : pathToFileURL(PAGE_FILE).href;

// route: the part of the address after #. '' is checkout and the pages,
// 'editor/12' the product editor, 'display' the customer display, 'receipt/5' a receipt.
export function loadPage(window, route = '') {
  return DEV_SERVER_URL
    ? window.loadURL(`${DEV_SERVER_URL}#/${route}`)
    : window.loadFile(PAGE_FILE, { hash: `/${route}` });
}

export function createWindow(options = {}) {
  const window = new BrowserWindow({
    icon: ICON,
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#1b1d21' : '#f5f5f3',
    webPreferences: { preload: PRELOAD },
    ...options,
  });
  window.webContents.on('will-navigate', (event) => event.preventDefault());
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  return window;
}
