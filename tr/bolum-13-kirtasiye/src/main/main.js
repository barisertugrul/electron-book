// main.js — Kırtasiye uygulamasının ana süreci.
//
// Görevleri: veritabanını açmak, dili seçmek, menüyü kurmak, IPC
// kanallarını kaydetmek ve ana pencereyi göstermek. İşin kendisi
// servislerde (shop.js) ve pencere yöneticisinde (window-manager.js).

import { app, dialog } from 'electron';
import path from 'node:path';

import { EDITION } from '../shared/edition.js';
import { createT, pickLanguage } from '../shared/i18n.js';
import { localeOf } from '../shared/money.js';
import { autoBackup, createBackup, restoreBackup } from './backup.js';
import { registerIpcHandlers } from './ipc.js';
import { buildMenu } from './menu.js';
import { Shop } from './shop.js';
import { WindowManager } from './window-manager.js';

// Uçtan uca testler her seferinde boş bir veri klasörüyle başlar
// (test/e2e/sale.spec.js). Normal kullanımda bu değişken tanımlı değildir.
if (process.env.SHOP_USER_DATA) app.setPath('userData', process.env.SHOP_USER_DATA);

// Tek örnek kilidi (Bölüm 10): iki kasa programı aynı veritabanına yazmasın.
// Henüz hiçbir pencere ve veritabanı açılmadığı için hemen çıkabiliriz.
if (!app.requestSingleInstanceLock()) process.exit(0);

// Veritabanı: Windows'ta C:\Users\<ad>\AppData\Roaming\Kırtasiye\shop.sqlite
// Uygulama hazır olmadan açıyoruz: kayıtlı dili Chromium başlamadan
// bilmemiz gerekiyor (aşağıdaki 'lang' anahtarı).
const shop = new Shop(path.join(app.getPath('userData'), 'shop.sqlite'));
const savedLanguage = shop.settings.getAll().language;
// Tarih kutusu gibi Chromium'un çizdiği parçalar da seçili dilde olsun.
if (savedLanguage) app.commandLine.appendSwitch('lang', localeOf(savedLanguage));

let language = EDITION.defaultLanguage;
const context = {
  shop,
  lastFile: null, // En son kaydedilen fiş PDF'i ("Klasörde göster" için)
  t: () => createT(language),
  info: () => ({ language, currency: EDITION.currency }),
  applySettings: (settings) => applyLanguage(settings.language),
};
const windows = new WindowManager(context.t);
context.windows = windows;

function applyLanguage(saved) {
  language = pickLanguage(saved, app.getLocale());
  buildMenu(context.t(), menuActions);
  windows.retitle();
}

const menuActions = {
  backup: () => createBackup(shop, windows.main, context.t()).catch(showError),
  restore: async () => {
    const result = await restoreBackup(shop, windows.main, context.t()).catch(showError);
    if (result?.restored) {
      applyLanguage(shop.settings.getAll().language);
      windows.broadcast('settings:changed', context.info());
      windows.broadcast('data:changed', 'all');
    }
  },
  openDisplay: () => windows.openDisplay(),
  about: () => {
    const t = context.t();
    dialog.showMessageBox(windows.main, {
      title: t('menu.about'),
      message: `${t('app.name')} ${app.getVersion()}`,
      detail: t('about.detail', { electron: process.versions.electron }),
    });
  },
};

function showError(error) {
  const t = context.t();
  dialog.showErrorBox(t('errors.title'), error.key ? t(error.key, error.params) : error.message);
}

// Kullanıcı programı ikinci kez açmaya çalışırsa mevcut pencereyi öne getir.
app.on('second-instance', () => windows.openMain());

app.whenReady().then(async () => {
  applyLanguage(savedLanguage);

  registerIpcHandlers(context);
  await windows.openMain();

  // Günlük otomatik yedek; hata olursa uygulamayı durdurmasın.
  autoBackup(shop).catch((error) => console.error('Otomatik yedek alınamadı:', error));

  app.on('will-quit', () => shop.close());
});

app.on('window-all-closed', () => app.quit());
