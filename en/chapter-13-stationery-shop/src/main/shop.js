// shop.js — The class that holds the database and the services together.
//
// The rest of the app reaches the database through this object's services,
// not directly: shop.products, shop.sales, shop.settings.
// Restoring a backup replaces the database file; open() sets the services
// up again with the new file.

import { DatabaseSync, backup } from 'node:sqlite';
import { copyFile } from 'node:fs/promises';

import { MIGRATIONS, openDatabase } from './database.js';
import { AppError } from './errors.js';
import { ProductService } from './product-service.js';
import { SaleService } from './sale-service.js';
import { SettingsService } from './settings-service.js';

export class Shop {
  #file;
  #db = null;

  constructor(file) {
    this.#file = file;
    this.open();
  }

  open() {
    this.#db = openDatabase(this.#file);
    this.settings = new SettingsService(this.#db);
    this.products = new ProductService(this.#db);
    this.sales = new SaleService(this.#db, this.products);
  }

  close() {
    this.#db?.close();
    this.#db = null;
  }

  // Copying the file while the app is open is not safe: a sale being written
  // at that moment could be half copied. SQLite's backup function writes a
  // consistent snapshot of the database to the file.
  async backupTo(file) {
    await backup(this.#db, file);
  }

  // Checks whether the chosen file is a backup of this app.
  static checkBackup(file) {
    let db;
    try {
      db = new DatabaseSync(file, { readOnly: true });
      const tables = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all().map((t) => t.name);
      if (!['products', 'sales', 'stock_movements'].every((name) => tables.includes(name))) throw new Error();
      if (db.prepare('PRAGMA user_version').get().user_version > MIGRATIONS.length) throw new Error();
      return db.prepare('SELECT COUNT(*) AS count FROM products').get().count;
    } catch {
      throw new AppError('errors.notABackup');
    } finally {
      db?.close();
    }
  }

  async restoreFrom(file) {
    Shop.checkBackup(file);
    this.close();
    try {
      await copyFile(file, this.#file);
    } finally {
      this.open(); // Even if copying fails, carry on with the old database
    }
  }
}
