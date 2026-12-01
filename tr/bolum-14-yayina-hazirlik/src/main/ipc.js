// ipc.js — Pencerelerin kullanabileceği bütün kanallar.
//
// Kanallar konularına göre gruplanmış: ürünler, stok, satış, ayarlar,
// yedek, pencereler. Her kanal bir servis metodunun ince bir kabuğudur;
// burada yalnızca gönderen denetlenir, gelen değerlerin türüne bakılır ve
// hatalar seçili dile çevrilir.

import { BrowserWindow, Notification, app as electronApp, dialog, ipcMain, shell } from 'electron';

import { DEMO_PRODUCTS } from '../shared/demo-products.js';
import { isValidDay } from '../shared/money.js';
import { createBackup, restoreBackup } from './backup.js';
import { AppError } from './errors.js';
import { logFolder } from './logger.js';
import { pageReady, printReceipt } from './receipt.js';
import { PAGE_URL } from './window.js';

function isTrusted(frame) {
  if (!frame) return false;
  const url = new URL(frame.url);
  url.hash = '';
  url.search = '';
  return url.href === PAGE_URL;
}

// --- Gelen değerlerin denetimi ---------------------------------------------------

function id(value) {
  if (!Number.isInteger(value) || value <= 0) throw new AppError('errors.invalidId');
  return value;
}

function day(value) {
  if (!isValidDay(value)) throw new AppError('errors.invalidDay');
  return value;
}

const text = (value, max = 100) => (typeof value === 'string' ? value.slice(0, max) : '');

// app: main.js'in verdiği bağlam
//   shop      — veritabanı ve servisler (shop.js)
//   windows   — pencere yöneticisi (window-manager.js)
//   t()       — o anki dilin çeviri fonksiyonu
//   info()    — dil ve para birimi
//   applySettings(settings) — dil değişince menüyü ve başlıkları yeniler
//   updater   — otomatik güncelleme (updater.js)
export function registerIpcHandlers(app) {
  const { shop, windows } = app;

  // Hata olursa işleyiciye { error: "seçili dilde mesaj" } döner.
  function handle(channel, listener) {
    ipcMain.handle(channel, async (event, ...args) => {
      if (!isTrusted(event.senderFrame)) throw new Error(`Untrusted sender: ${channel}`);
      try {
        return await listener(...args, event);
      } catch (error) {
        const t = app.t();
        if (error instanceof AppError) return { error: t(error.key, error.params) };
        console.error(error);
        return { error: t('errors.unexpected', { message: error.message }) };
      }
    });
  }

  // Veri değişince bütün pencereler kendini yenilesin.
  const changed = (scope) => windows.broadcast('data:changed', scope);
  const parentOf = (event) => BrowserWindow.fromWebContents(event.sender);

  // --- Uygulama ve ayarlar ---------------------------------------------------------

  handle('app:info', () => app.info());
  handle('settings:get', () => shop.settings.getAll());
  handle('settings:update', (patch) => {
    const settings = shop.settings.update(patch);
    app.applySettings(settings);
    windows.broadcast('settings:changed', app.info());
    return settings;
  });

  // Yazıcı listesini Chromium verir; bunun için bir sayfa (webContents) gerekir.
  handle('printers:list', async (event) => {
    const printers = await event.sender.getPrintersAsync();
    return printers.map((p) => ({ name: p.name, displayName: p.displayName }));
  });

  // --- Ürünler ---------------------------------------------------------------------

  handle('products:list', (filter) =>
    shop.products.list({ search: text(filter?.search), lowOnly: filter?.lowOnly === true }),
  );
  handle('products:get', (productId) => shop.products.get(id(productId)));
  handle('products:categories', () => shop.products.categories());
  handle('products:suggest', (query) => shop.products.suggest(text(query, 40)));
  handle('products:find-barcode', (barcode) => shop.products.findByBarcode(text(barcode, 20)));

  handle('products:open-editor', (productId) => {
    windows.openEditor(productId === null ? null : id(productId));
  });

  handle('products:save', (input, event) => {
    const product = shop.products.save(input);
    changed('products');
    windows.closeSender(event.sender); // Düzenleme penceresinden geldiyse kapat
    return product;
  });

  // Silme onayını ana süreç sorar (Bölüm 12'deki gibi).
  handle('products:deactivate', async (productId, event) => {
    const product = shop.products.get(id(productId));
    const t = app.t();
    const { response } = await dialog.showMessageBox(parentOf(event), {
      type: 'warning',
      title: t('products.removeTitle'),
      message: t('products.removeMessage', { name: product.name }),
      detail: t('products.removeDetail'),
      buttons: [t('products.removeYes'), t('common.cancel')],
      defaultId: 1,
      cancelId: 1,
    });
    if (response !== 0) return { removed: false };
    shop.products.deactivate(product.id);
    changed('products');
    return { removed: true };
  });

  handle('products:load-demo', () => {
    const count = shop.products.loadDemo(DEMO_PRODUCTS);
    changed('products');
    return { count };
  });

  // --- Stok ---------------------------------------------------------------------------

  handle('stock:receive', (input) => {
    const product = shop.products.receive({
      productId: id(input?.productId),
      quantity: input?.quantity,
      note: text(input?.note, 120),
    });
    changed('stock');
    return product;
  });

  handle('stock:adjust', (input) => {
    const product = shop.products.adjust({
      productId: id(input?.productId),
      stock: input?.stock,
      note: text(input?.note, 120),
    });
    changed('stock');
    return product;
  });

  handle('stock:movements', (filter) =>
    shop.products.movements({ productId: filter?.productId ? id(filter.productId) : undefined }),
  );

  // --- Satış ve fiş --------------------------------------------------------------------

  async function print(saleId) {
    const { printer, paperWidth } = shop.settings.getAll();
    const result = await printReceipt(saleId, { printer, paperWidth, folderName: app.t()('receipt.folder') });
    if (result.filePath) app.lastFile = result.filePath;
    return result;
  }

  handle('sales:complete', async (input) => {
    const { sale, lowStock } = shop.sales.complete(input);
    changed('sales');
    const settings = shop.settings.getAll();

    // Kritik stok bildirimi: bu satışla en az stok seviyesine inen ürünler.
    if (settings.lowStockAlerts && lowStock.length > 0 && Notification.isSupported()) {
      const t = app.t();
      const names = lowStock.map((p) => `${p.name} (${p.stock})`).join(', ');
      new Notification({ title: t('notify.lowStockTitle'), body: t('notify.lowStockBody', { names }) }).show();
    }

    // Fişi otomatik yazdırma açıksa, yazdırma hatası satışı geri almaz;
    // yalnızca kullanıcıya bildirilir.
    let printed = null;
    if (settings.autoPrint) {
      printed = await print(sale.id).catch((error) => ({ error: app.t()('errors.printFailed', { message: error.message }) }));
    }
    return { sale, lowStock, printed };
  });

  handle('sales:get', (saleId) => shop.sales.get(id(saleId)));
  handle('sales:day', (value) => shop.sales.daySummary(day(value)));
  handle('sales:print', async (saleId) => {
    try {
      return await print(id(saleId));
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('errors.printFailed', { message: error.message });
    }
  });

  // Fiş penceresi çizimi bitirince haber verir (cevap beklemeyen send/on).
  ipcMain.on('page:ready', (event) => {
    if (isTrusted(event.senderFrame)) pageReady(event.sender);
  });

  handle('files:show-last', () => app.lastFile && shell.showItemInFolder(app.lastFile));

  // --- Yedek ----------------------------------------------------------------------------

  handle('backup:create', (event) => createBackup(shop, parentOf(event), app.t()));
  handle('backup:restore', async (event) => {
    const result = await restoreBackup(shop, parentOf(event), app.t());
    if (result.restored) {
      app.applySettings(shop.settings.getAll());
      windows.broadcast('settings:changed', app.info());
      changed('all');
    }
    return result;
  });

  // --- Pencereler ------------------------------------------------------------------------

  handle('display:open', () => {
    windows.openDisplay();
  });
  handle('window:close', (event) => windows.closeSender(event.sender));

  // --- Uygulama: sürüm, güncelleme, kayıtlar (Bölüm 14) ---------------------------------

  handle('app:version', () => ({
    version: electronApp.getVersion(),
    electron: process.versions.electron,
    chrome: process.versions.chrome,
    node: process.versions.node,
    platform: `${process.platform}-${process.arch}`,
  }));
  handle('updates:status', () => app.updater.status);
  handle('updates:check', () => app.updater.check());
  handle('updates:install', () => app.updater.install());
  handle('logs:open', () => shell.openPath(logFolder()));
}
