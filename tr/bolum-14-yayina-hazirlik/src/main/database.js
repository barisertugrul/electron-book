// database.js — Veritabanını açar ve tabloları güncel sürüme taşır.
//
// Bölüm 12'deki yöntemin aynısı: node:sqlite, PRAGMA user_version ile
// sürüm takibi ve her taşımanın bir veritabanı işleminde çalışması.

import { DatabaseSync } from 'node:sqlite';

export const MIGRATIONS = [
  // Sürüm 1
  (db) => {
    db.exec(`
      CREATE TABLE products (
        id           INTEGER PRIMARY KEY,
        barcode      TEXT UNIQUE,
        name         TEXT NOT NULL,
        category     TEXT NOT NULL DEFAULT '',
        price        INTEGER NOT NULL CHECK (price >= 0),
        cost         INTEGER NOT NULL DEFAULT 0 CHECK (cost >= 0),
        tracks_stock INTEGER NOT NULL DEFAULT 1,
        stock        INTEGER NOT NULL DEFAULT 0,
        min_stock    INTEGER NOT NULL DEFAULT 0,
        active       INTEGER NOT NULL DEFAULT 1,
        created_at   TEXT NOT NULL
      );

      CREATE TABLE sales (
        id         INTEGER PRIMARY KEY,
        created_at TEXT NOT NULL,
        total      INTEGER NOT NULL,
        payment    TEXT NOT NULL CHECK (payment IN ('cash', 'card')),
        paid       INTEGER NOT NULL,
        change     INTEGER NOT NULL
      );

      -- Satış anındaki ad ve fiyatı da saklarız: ürünün fiyatı sonradan
      -- değişse bile eski fişler aynı kalmalı.
      CREATE TABLE sale_items (
        id         INTEGER PRIMARY KEY,
        sale_id    INTEGER NOT NULL REFERENCES sales (id),
        product_id INTEGER NOT NULL REFERENCES products (id),
        name       TEXT NOT NULL,
        price      INTEGER NOT NULL,
        cost       INTEGER NOT NULL,
        quantity   INTEGER NOT NULL CHECK (quantity > 0)
      );

      -- Stoktaki her değişikliğin kaydı: satış, mal girişi, sayım düzeltmesi.
      -- quantity işaretlidir: satışta eksi, girişte artı.
      CREATE TABLE stock_movements (
        id         INTEGER PRIMARY KEY,
        product_id INTEGER NOT NULL REFERENCES products (id),
        created_at TEXT NOT NULL,
        kind       TEXT NOT NULL CHECK (kind IN ('initial', 'sale', 'purchase', 'adjust')),
        quantity   INTEGER NOT NULL,
        stock      INTEGER NOT NULL, -- Hareketten sonraki stok
        note       TEXT NOT NULL DEFAULT '',
        sale_id    INTEGER REFERENCES sales (id)
      );

      CREATE TABLE settings (
        key   TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );

      CREATE INDEX sales_created_at ON sales (created_at);
      CREATE INDEX sale_items_sale ON sale_items (sale_id);
      CREATE INDEX stock_movements_product ON stock_movements (product_id, created_at);
    `);
  },
];

// fn'i bir veritabanı işleminde çalıştırır: ya hepsi kaydedilir ya hiçbiri.
// Zaten açık bir işlemin içinden çağrılırsa (örneğin satış sırasında stok
// düşülürken) yeni işlem açmaz; dıştaki işlemin parçası olur.
export function inTransaction(db, fn) {
  if (db.isTransaction) return fn();
  db.exec('BEGIN');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

export function migrate(db, migrations = MIGRATIONS) {
  const { user_version: current } = db.prepare('PRAGMA user_version').get();
  if (current > migrations.length) {
    // Uygulamanın daha yeni bir sürümünün yedeği eski sürüme yüklenmiş olabilir.
    throw new Error(`Veritabanı sürümü (${current}) bu uygulamadan yeni.`);
  }
  for (let version = current + 1; version <= migrations.length; version++) {
    inTransaction(db, () => {
      migrations[version - 1](db);
      db.exec(`PRAGMA user_version = ${version}`);
    });
  }
}

export function openDatabase(file) {
  const db = new DatabaseSync(file);
  db.exec('PRAGMA foreign_keys = ON');
  migrate(db);
  return db;
}
