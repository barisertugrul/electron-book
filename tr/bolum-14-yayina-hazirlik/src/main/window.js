// window.js — Pencere oluşturma ve sayfa yükleme (Bölüm 12'deki gibi).

import { BrowserWindow, app, nativeTheme } from 'electron';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const DEV_SERVER_URL = MAIN_WINDOW_VITE_DEV_SERVER_URL;
const PAGE_FILE = path.join(__dirname, `../renderer/${MAIN_WINDOW_VITE_NAME}/index.html`);
const PRELOAD = path.join(__dirname, 'preload.cjs');
// Paketlenmiş uygulamada Vite eklentisi yalnızca .vite klasörünü pakete
// koyar; simgeyi forge.config.mjs'teki extraResource, resources klasörüne kopyalar.
const ICON = app.isPackaged
  ? path.join(process.resourcesPath, 'icon.png')
  : path.join(app.getAppPath(), 'assets', 'icon.png');

export const PAGE_URL = DEV_SERVER_URL ? new URL(DEV_SERVER_URL).href : pathToFileURL(PAGE_FILE).href;

// route: adresin # işaretinden sonraki kısmı. '' kasa ve sayfalar,
// 'editor/12' ürün düzenleme, 'display' müşteri ekranı, 'receipt/5' fiş.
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
