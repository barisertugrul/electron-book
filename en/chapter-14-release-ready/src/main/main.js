// main.js — The main process of the Stationery Shop app (Chapter 14: release-ready).
//
// Three new jobs join those of Chapter 13: starting the error log,
// answering the commands of the Windows installer (Squirrel) and setting up
// automatic updates. The start-up code now lives in start(); every time the
// app opens it first asks "should I really start?"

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

// End-to-end tests start with an empty data folder every time
// (test/e2e/sale.spec.js). In normal use this variable is not set.
if (process.env.SHOP_USER_DATA) app.setPath('userData', process.env.SHOP_USER_DATA);

// On Windows, during installation, update and removal, Squirrel briefly
// starts the app with a special command (to create or delete the desktop
// shortcut). squirrelStartup is then true and the package quits the app
// itself when it is done; we must wait without opening any window.
if (squirrelStartup) {
  // Do nothing.
} else if (!app.requestSingleInstanceLock()) {
  // Single instance lock (Chapter 10): two checkout apps must not write to one database.
  app.quit();
} else {
  start();
}

function start() {
  setupLogging();

  // Database: on Windows, C:\Users\<name>\AppData\Roaming\Stationery Shop\shop.sqlite
  // We open it before the app is ready: we need the saved language before
  // Chromium starts (the 'lang' switch below).
  const shop = new Shop(path.join(app.getPath('userData'), 'shop.sqlite'));
  const savedLanguage = shop.settings.getAll().language;
  // Parts that Chromium draws, like the date box, should use the selected language too.
  if (savedLanguage) app.commandLine.appendSwitch('lang', localeOf(savedLanguage));

  let language = EDITION.defaultLanguage;
  const context = {
    shop,
    lastFile: null, // The last saved receipt PDF (for "Show in folder")
    t: () => createT(language),
    info: () => ({ language, currency: EDITION.currency }),
    applySettings: (settings) => applyLanguage(settings.language),
  };
  const windows = new WindowManager(context.t);
  context.windows = windows;
  // When the update state changes, tell every window (the Settings page shows it).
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
      // From the menu, open the Settings page so the result is visible.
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

  // If the user tries to open the app a second time, bring the open window forward.
  app.on('second-instance', () => windows.openMain());

  app.whenReady().then(async () => {
    applyLanguage(savedLanguage);

    registerIpcHandlers(context);
    await windows.openMain();
    console.info('Main window opened.'); // The release test waits for this line
    updater.start();

    // Daily automatic backup; an error must not stop the app.
    autoBackup(shop).catch((error) => console.error('Automatic backup failed:', error));

    app.on('will-quit', () => shop.close());
  });

  app.on('window-all-closed', () => app.quit());
}
