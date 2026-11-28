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

// --- 6.6 Özel protokol ------------------------------------------------------
// app:// şemasını "standart ve güvenli" bir web adresi gibi tanıtıyoruz.
// Bu çağrı, uygulama hazır olmadan ÖNCE yapılmalıdır.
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
      // Sayfa klasörünün dışına çıkmaya çalışan istek
      return new Response('Yasak', { status: 403 });
    }
    try {
      return await net.fetch(pathToFileURL(filePath).href);
    } catch {
      return new Response('Bulunamadı', { status: 404 });
    }
  });
}

// --- 6.4 Göndericiyi doğrulamak --------------------------------------------
function isTrustedSender(event) {
  return isAppUrl(event.senderFrame?.url ?? '');
}

// ipcMain.handle'ın göndericiyi kontrol eden hali.
function handle(channel, listener) {
  ipcMain.handle(channel, (event, ...args) => {
    if (!isTrustedSender(event)) {
      throw new Error(`Güvenilmeyen gönderici: ${channel}`);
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

  // İşleyici bir bağlantıyı tarayıcıda açmak istediğinde. Gelen adres
  // güvenilmeyen girdidir: izin listesinden geçmezse açılmaz.
  handle('link:open-external', async (url) => {
    if (!isSafeExternalUrl(String(url))) return false;
    await shell.openExternal(String(url));
    return true;
  });
}

// --- 6.5 Gezinmeyi ve yeni pencereleri sınırlamak ---------------------------
// Uygulamada oluşturulan HER web içeriği için (ileride eklenecek pencereler
// dahil) aynı kuralları uygular.
app.on('web-contents-created', (_event, contents) => {
  // Sayfa kendi adresimizin dışına gidemez.
  contents.on('will-navigate', (event, url) => {
    if (!isAppUrl(url)) event.preventDefault();
  });

  // window.open ve target="_blank" bağlantıları yeni pencere açamaz.
  // Güvenli bir dış adresse kullanıcının tarayıcısında açılır.
  contents.setWindowOpenHandler(({ url }) => {
    if (isSafeExternalUrl(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
});

function createWindow() {
  const win = new BrowserWindow({
    width: 760,
    height: 600,
    title: 'Güvenli Şablon',
    backgroundColor: '#16181d',
    webPreferences: {
      preload: PRELOAD,
      // 6.2: Bu üç değer Electron 45'te zaten varsayılandır. Şablonda açıkça
      // yazıyoruz ki biri yanlışlıkla değiştirirse göze batsın.
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      // Varsayılanı zaten true; asla kapatmayın.
      webSecurity: true,
    },
  });
  win.loadURL(`${APP_ORIGIN}/index.html`);
}

app.whenReady().then(() => {
  // Sayfanın kamera, mikrofon, konum, bildirim gibi izin isteklerini
  // varsayılan olarak reddet. Gereken olursa tek tek izin verilir.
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
