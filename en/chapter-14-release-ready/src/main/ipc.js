// ipc.js — All the channels the windows can use.
//
// The channels are grouped by topic: products, stock, sales, settings,
// backup, windows. Each channel is a thin shell around a service method;
// here we only check the sender, check the types of incoming values and
// translate errors into the selected language.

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

// --- Checking incoming values ----------------------------------------------------------

function id(value) {
  if (!Number.isInteger(value) || value <= 0) throw new AppError('errors.invalidId');
  return value;
}

function day(value) {
  if (!isValidDay(value)) throw new AppError('errors.invalidDay');
  return value;
}

const text = (value, max = 100) => (typeof value === 'string' ? value.slice(0, max) : '');

// app: the context that main.js passes in
//   shop      — database and services (shop.js)
//   windows   — window manager (window-manager.js)
//   t()       — translation function for the current language
//   info()    — language and currency
//   applySettings(settings) — rebuilds the menu and titles when the language changes
//   updater   — automatic updates (updater.js)
export function registerIpcHandlers(app) {
  const { shop, windows } = app;

  // On error, the renderer gets { error: "message in the selected language" }.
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

  // When data changes, every window should refresh itself.
  const changed = (scope) => windows.broadcast('data:changed', scope);
  const parentOf = (event) => BrowserWindow.fromWebContents(event.sender);

  // --- App and settings --------------------------------------------------------------------

  handle('app:info', () => app.info());
  handle('settings:get', () => shop.settings.getAll());
  handle('settings:update', (patch) => {
    const settings = shop.settings.update(patch);
    app.applySettings(settings);
    windows.broadcast('settings:changed', app.info());
    return settings;
  });

  // Chromium provides the printer list; it needs a page (webContents) for that.
  handle('printers:list', async (event) => {
    const printers = await event.sender.getPrintersAsync();
    return printers.map((p) => ({ name: p.name, displayName: p.displayName }));
  });

  // --- Products ------------------------------------------------------------------------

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
    windows.closeSender(event.sender); // Close it if it came from the editor window
    return product;
  });

  // The main process asks for the removal confirmation (as in Chapter 12).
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

  // --- Stock ---------------------------------------------------------------------------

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

  // --- Sales and receipts --------------------------------------------------------------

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

    // Low-stock notification: products that reached their low-stock level with this sale.
    if (settings.lowStockAlerts && lowStock.length > 0 && Notification.isSupported()) {
      const t = app.t();
      const names = lowStock.map((p) => `${p.name} (${p.stock})`).join(', ');
      new Notification({ title: t('notify.lowStockTitle'), body: t('notify.lowStockBody', { names }) }).show();
    }

    // If automatic receipt printing is on, a printing error does not undo the sale;
    // the user is only told about it.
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

  // The receipt window reports when it has finished drawing (send/on, no reply).
  ipcMain.on('page:ready', (event) => {
    if (isTrusted(event.senderFrame)) pageReady(event.sender);
  });

  handle('files:show-last', () => app.lastFile && shell.showItemInFolder(app.lastFile));

  // --- Backup ----------------------------------------------------------------------------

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

  // --- Windows ---------------------------------------------------------------------------

  handle('display:open', () => {
    windows.openDisplay();
  });
  handle('window:close', (event) => windows.closeSender(event.sender));

  // --- App: version, updates, logs (Chapter 14) -------------------------------------------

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
