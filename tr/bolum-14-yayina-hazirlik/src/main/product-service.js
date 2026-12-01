// product-service.js — Ürünler ve stok hareketleri.
//
// Ürünlerle ilgili bütün SQL bu sınıfta. IPC katmanı, satış servisi ve
// testler yalnızca buradaki metotları çağırır (Köşe Taşı 11).

import { timestamp } from '../shared/money.js';
import { inTransaction } from './database.js';
import { AppError } from './errors.js';

const MAX_PRICE = 100_000_000; // 1 milyon (kuruş cinsinden)
const MAX_STOCK = 1_000_000;

// Veritabanı satırını arayüzün kullandığı biçime çevirir.
function toProduct(row) {
  return row && {
    id: row.id,
    barcode: row.barcode ?? '',
    name: row.name,
    category: row.category,
    price: row.price,
    cost: row.cost,
    tracksStock: row.tracks_stock === 1,
    stock: row.stock,
    minStock: row.min_stock,
    active: row.active === 1,
    low: row.tracks_stock === 1 && row.stock <= row.min_stock,
  };
}

const isCount = (value, max) => Number.isInteger(value) && value >= 0 && value <= max;

export class ProductService {
  #db;

  constructor(db) {
    this.#db = db;
  }

  // --- Okuma ------------------------------------------------------------------

  // filter: { search: 'defter', lowOnly: true }
  list({ search = '', lowOnly = false } = {}) {
    const where = ['active = 1'];
    const values = [];
    if (search.trim()) {
      where.push('(name LIKE ? OR barcode LIKE ? OR category LIKE ?)');
      const pattern = `%${search.trim()}%`;
      values.push(pattern, pattern, pattern);
    }
    if (lowOnly) where.push('tracks_stock = 1 AND stock <= min_stock');
    const rows = this.#db
      .prepare(`SELECT * FROM products WHERE ${where.join(' AND ')} ORDER BY name COLLATE NOCASE`)
      .all(...values);
    return rows.map(toProduct);
  }

  get(id) {
    return toProduct(this.#db.prepare('SELECT * FROM products WHERE id = ?').get(id));
  }

  findByBarcode(barcode) {
    return toProduct(this.#db.prepare('SELECT * FROM products WHERE barcode = ? AND active = 1').get(barcode));
  }

  // Kasadaki arama kutusu için: adında ya da barkodunda geçen ilk birkaç ürün.
  suggest(text, limit = 8) {
    const pattern = `%${text.trim()}%`;
    return this.#db
      .prepare(
        `SELECT * FROM products WHERE active = 1 AND (name LIKE ? OR barcode LIKE ?)
         ORDER BY name COLLATE NOCASE LIMIT ?`,
      )
      .all(pattern, pattern, limit)
      .map(toProduct);
  }

  categories() {
    return this.#db
      .prepare("SELECT DISTINCT category FROM products WHERE category <> '' ORDER BY category COLLATE NOCASE")
      .all()
      .map((row) => row.category);
  }

  // --- Ekleme ve düzenleme ----------------------------------------------------------

  #validate(input) {
    const product = {
      barcode: String(input?.barcode ?? '').trim(),
      name: String(input?.name ?? '').trim(),
      category: String(input?.category ?? '').trim(),
      price: input?.price,
      cost: input?.cost ?? 0,
      tracksStock: input?.tracksStock !== false,
      stock: input?.stock ?? 0,
      minStock: input?.minStock ?? 0,
    };
    if (!product.name || product.name.length > 80) throw new AppError('errors.invalidName');
    if (product.barcode && !/^\d{4,14}$/.test(product.barcode)) throw new AppError('errors.invalidBarcode');
    if (product.category.length > 40) throw new AppError('errors.invalidCategory');
    if (!isCount(product.price, MAX_PRICE) || !isCount(product.cost, MAX_PRICE)) {
      throw new AppError('errors.invalidPrice');
    }
    if (!isCount(product.stock, MAX_STOCK) || !isCount(product.minStock, MAX_STOCK)) {
      throw new AppError('errors.invalidStock');
    }
    // Aynı barkod iki ürüne verilemez (tablodaki UNIQUE kuralı da engeller,
    // ama kullanıcıya anlaşılır bir mesaj göstermek için önce biz bakıyoruz).
    const owner = product.barcode && this.#db.prepare('SELECT id FROM products WHERE barcode = ?').get(product.barcode);
    if (owner && owner.id !== input.id) throw new AppError('errors.duplicateBarcode', { barcode: product.barcode });
    return product;
  }

  // input.id varsa günceller, yoksa ekler. Stok yalnızca yeni üründe buradan
  // girilir; sonraki değişiklikler stok hareketi olarak kaydedilmeli.
  save(input) {
    const product = this.#validate(input);
    return inTransaction(this.#db, () => {
      if (input.id) {
        this.#db
          .prepare(
            `UPDATE products SET barcode = ?, name = ?, category = ?, price = ?, cost = ?,
             tracks_stock = ?, min_stock = ? WHERE id = ? AND active = 1`,
          )
          .run(
            product.barcode || null,
            product.name,
            product.category,
            product.price,
            product.cost,
            product.tracksStock ? 1 : 0,
            product.minStock,
            input.id,
          );
        return this.get(input.id);
      }
      const stock = product.tracksStock ? product.stock : 0;
      const { lastInsertRowid } = this.#db
        .prepare(
          `INSERT INTO products (barcode, name, category, price, cost, tracks_stock, stock, min_stock, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          product.barcode || null,
          product.name,
          product.category,
          product.price,
          product.cost,
          product.tracksStock ? 1 : 0,
          stock,
          product.minStock,
          timestamp(),
        );
      const id = Number(lastInsertRowid);
      if (stock > 0) this.#move(id, 'initial', stock, stock, '');
      return this.get(id);
    });
  }

  // Ürünü silmiyoruz, yalnızca listeden kaldırıyoruz: eski satışlar ve
  // fişler bu ürüne bağlı ve geçmişte nasıl göründülerse öyle kalmalılar.
  deactivate(id) {
    this.#db.prepare('UPDATE products SET active = 0, barcode = NULL WHERE id = ?').run(id);
  }

  // --- Stok ---------------------------------------------------------------------

  #move(productId, kind, quantity, stock, note, saleId = null) {
    this.#db
      .prepare(
        `INSERT INTO stock_movements (product_id, created_at, kind, quantity, stock, note, sale_id)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(productId, timestamp(), kind, quantity, stock, note, saleId);
  }

  #stockProduct(productId) {
    const product = this.get(productId);
    if (!product || !product.active) throw new AppError('errors.productNotFound');
    if (!product.tracksStock) throw new AppError('errors.noStockTracking', { name: product.name });
    return product;
  }

  // Mal girişi: toptancıdan 50 defter geldi.
  receive({ productId, quantity, note = '' }) {
    if (!Number.isInteger(quantity) || quantity <= 0 || quantity > MAX_STOCK) throw new AppError('errors.invalidQuantity');
    return inTransaction(this.#db, () => {
      const product = this.#stockProduct(productId);
      const stock = product.stock + quantity;
      this.#db.prepare('UPDATE products SET stock = ? WHERE id = ?').run(stock, productId);
      this.#move(productId, 'purchase', quantity, stock, String(note).slice(0, 120));
      return this.get(productId);
    });
  }

  // Sayım: rafta gerçekte 12 tane var. Fark, hareket olarak kaydedilir.
  adjust({ productId, stock, note = '' }) {
    if (!isCount(stock, MAX_STOCK)) throw new AppError('errors.invalidStock');
    return inTransaction(this.#db, () => {
      const product = this.#stockProduct(productId);
      const difference = stock - product.stock;
      if (difference === 0) return product;
      this.#db.prepare('UPDATE products SET stock = ? WHERE id = ?').run(stock, productId);
      this.#move(productId, 'adjust', difference, stock, String(note).slice(0, 120));
      return this.get(productId);
    });
  }

  // Satış servisi, kendi veritabanı işleminin içinden çağırır.
  sell(productId, quantity, saleId) {
    const product = this.get(productId);
    if (!product.tracksStock) return product;
    const stock = product.stock - quantity;
    this.#db.prepare('UPDATE products SET stock = ? WHERE id = ?').run(stock, productId);
    this.#move(productId, 'sale', -quantity, stock, '', saleId);
    return this.get(productId);
  }

  movements({ productId, limit = 200 } = {}) {
    const where = productId ? 'WHERE m.product_id = ?' : '';
    const values = productId ? [productId, limit] : [limit];
    return this.#db
      .prepare(
        `SELECT m.id, m.created_at AS createdAt, m.kind, m.quantity, m.stock, m.note, m.sale_id AS saleId,
                p.name AS productName
           FROM stock_movements m JOIN products p ON p.id = m.product_id
           ${where} ORDER BY m.created_at DESC, m.id DESC LIMIT ?`,
      )
      .all(...values);
  }

  // --- Örnek veri -------------------------------------------------------------------

  // Yalnızca henüz hiç ürün yokken çalışır; var olan veriyi bozmasın.
  loadDemo(products) {
    const { count } = this.#db.prepare('SELECT COUNT(*) AS count FROM products').get();
    if (count > 0) throw new AppError('errors.demoNotEmpty');
    return inTransaction(this.#db, () => {
      for (const product of products) this.save(product);
      return products.length;
    });
  }
}
