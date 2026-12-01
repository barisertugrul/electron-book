// shop.js — Veritabanını ve servisleri bir arada tutan sınıf.
//
// Uygulamanın geri kalanı veritabanına doğrudan değil, bu nesnenin
// servisleri üzerinden ulaşır: shop.products, shop.sales, shop.settings.
// Yedekten geri yüklerken veritabanı dosyası değişir; open() servisleri
// yeni dosyayla baştan kurar.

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

  // Uygulama açıkken dosyayı kopyalamak güvenli değildir: o anda yazılan
  // bir satış yarım kopyalanabilir. SQLite'ın yedekleme işlevi, veritabanının
  // tutarlı bir anını dosyaya yazar.
  async backupTo(file) {
    await backup(this.#db, file);
  }

  // Seçilen dosyanın bu uygulamanın yedeği olup olmadığına bakar.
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
      this.open(); // Kopyalama başarısız olsa bile eski veritabanıyla devam et
    }
  }
}
