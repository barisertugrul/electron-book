// database.js — Opens the database and migrates the tables to the current version.
//
// The same method as in Chapter 12: node:sqlite, version tracking with
// PRAGMA user_version, and each migration running in a database transaction.

import { DatabaseSync } from 'node:sqlite';

export const MIGRATIONS = [
  // Version 1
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

      -- We also keep the name and price at the time of the sale: old receipts
      -- must stay the same even if the product's price changes later.
      CREATE TABLE sale_items (
        id         INTEGER PRIMARY KEY,
        sale_id    INTEGER NOT NULL REFERENCES sales (id),
        product_id INTEGER NOT NULL REFERENCES products (id),
        name       TEXT NOT NULL,
        price      INTEGER NOT NULL,
        cost       INTEGER NOT NULL,
        quantity   INTEGER NOT NULL CHECK (quantity > 0)
      );

      -- A record of every stock change: sale, delivery, count correction.
      -- quantity is signed: negative for a sale, positive for a delivery.
      CREATE TABLE stock_movements (
        id         INTEGER PRIMARY KEY,
        product_id INTEGER NOT NULL REFERENCES products (id),
        created_at TEXT NOT NULL,
        kind       TEXT NOT NULL CHECK (kind IN ('initial', 'sale', 'purchase', 'adjust')),
        quantity   INTEGER NOT NULL,
        stock      INTEGER NOT NULL, -- Stock after the movement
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

// Runs fn in a database transaction: either everything is saved or nothing.
// When called from inside an open transaction (for example, while stock is
// reduced during a sale), it does not open a new one; it joins the outer one.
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
    // A backup from a newer version of the app may have been restored into an older one.
    throw new Error(`The database version (${current}) is newer than this app.`);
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
