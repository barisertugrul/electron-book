// main.js — Kırtasiye uygulamasının ana süreci (Bölüm 14: yayına hazır).
//
// Bölüm 13'teki görevlere üç yenisi eklendi: hata kayıtlarını başlatmak,
// Windows yükleyicisinin (Squirrel) komutlarını karşılamak ve otomatik
// güncellemeyi kurmak. Başlangıç kodu artık start() fonksiyonunda;
// uygulama her açılışta önce "gerçekten başlamalı mıyım?" diye soruyor.

import { app, dialog, shell } from 'electron';
import squirrelStartup from 'electron-squirrel-startup';
import path from 'node:path';

import { EDITION } from '../shared/edition.js';
import { createT, pickLanguage } from '../shared/i18n.js';
import { localeOf } from '../shared/money.js';
import { autoBackup, createBackup, restoreBackup } from './backup.js';
import { registerIpcHandlers } from './ipc.js';
import { logFolder, setupLogging } from './logger.js';
import { buildMenu } from './menu.js';
import { Shop } from './shop.js';
import { Updater } from './updater.js';
import { WindowManager } from './window-manager.js';

// Uçtan uca testler her seferinde boş bir veri klasörüyle başlar
// (test/e2e/sale.spec.js). Normal kullanımda bu değişken tanımlı değildir.
if (process.env.SHOP_USER_DATA) app.setPath('userData', process.env.SHOP_USER_DATA);

// Windows'ta kurulum, güncelleme ve kaldırma sırasında Squirrel uygulamayı
// kısa bir süre için özel bir komutla açar (masaüstü kısayolunu yapmak ya da
// silmek için). squirrelStartup bu durumda true olur ve işi bitince
// uygulamayı kendisi kapatır; biz hiçbir pencere açmadan beklemeliyiz.
if (squirrelStartup) {
  // Hiçbir şey yapma.
} else if (!app.requestSingleInstanceLock()) {
  // Tek örnek kilidi (Bölüm 10): iki kasa programı aynı veritabanına yazmasın.
  app.quit();
} else {
  start();
}

function start() {
  setupLogging();

  // Veritabanı: Windows'ta C:\Users\<ad>\AppData\Roaming\Kırtasiye\shop.sqlite
  // Uygulama hazır olmadan açıyoruz: Kayıtlı dili Chromium başlamadan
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
  // Güncelleme durumu değişince bütün pencerelere haber ver (Ayarlar sayfası gösterir).
  const updater = new Updater((status) => windows.broadcast('updates:changed', status));
  context.updater = updater;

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
    checkUpdates: () => {
      // Menüden gelince sonucu görmek için Ayarlar sayfasını aç.
      windows.openMain();
      windows.broadcast('navigate', 'settings');
      updater.check();
    },
    openLogs: () => shell.openPath(logFolder()),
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
    console.info('Ana pencere açıldı.'); // Yayın testi bu satırı bekler
    updater.start();

    // Günlük otomatik yedek; hata olursa uygulamayı durdurmasın.
    autoBackup(shop).catch((error) => console.error('Otomatik yedek alınamadı:', error));

    app.on('will-quit', () => shop.close());
  });

  app.on('window-all-closed', () => app.quit());
}
