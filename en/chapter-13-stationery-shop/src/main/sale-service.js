// sale-service.js — Sales and the daily report.
//
// A sale touches several tables at once: the sale record, the sale items,
// the products' stock and the stock movements. All of this happens in ONE
// database transaction, so a sale that fails halfway cannot corrupt the stock.

import { MAX_QUANTITY } from '../shared/barcode.js';
import { timestamp } from '../shared/money.js';
import { inTransaction } from './database.js';
import { AppError } from './errors.js';

export class SaleService {
  #db;
  #products;

  // We take the product service from outside: reducing stock is its job.
  constructor(db, products) {
    this.#db = db;
    this.#products = products;
  }

  // input: { items: [{ productId, quantity }], payment: 'cash' | 'card', paid }
  // Returns { sale, lowStock } — lowStock: products that ran low with this sale.
  complete(input) {
    const items = Array.isArray(input?.items) ? input.items : [];
    if (items.length === 0 || items.length > 200) throw new AppError('errors.emptyCart');
    if (!['cash', 'card'].includes(input.payment)) throw new AppError('errors.invalidPayment');

    return inTransaction(this.#db, () => {
      // 1. Check the products and stock, and work out the total. We do not take
      //    the price from the renderer: it only says which product and how many.
      const lines = items.map(({ productId, quantity }) => {
        if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) {
          throw new AppError('errors.invalidQuantity');
        }
        const product = this.#products.get(productId);
        if (!product || !product.active) throw new AppError('errors.productNotFound');
        return { product, quantity };
      });

      // The same product can be on two cart lines; check stock against the total.
      const needed = new Map();
      for (const { product, quantity } of lines) needed.set(product.id, (needed.get(product.id) ?? 0) + quantity);
      for (const { product } of lines) {
        if (product.tracksStock && product.stock < needed.get(product.id)) {
          throw new AppError('errors.outOfStock', { name: product.name, stock: product.stock });
        }
      }

      const total = lines.reduce((sum, { product, quantity }) => sum + product.price * quantity, 0);
      const paid = input.payment === 'card' ? total : input.paid;
      if (!Number.isInteger(paid) || paid < total) throw new AppError('errors.notEnoughPaid');

      // 2. Save the sale and its items.
      const { lastInsertRowid } = this.#db
        .prepare('INSERT INTO sales (created_at, total, payment, paid, change) VALUES (?, ?, ?, ?, ?)')
        .run(timestamp(), total, input.payment, paid, paid - total);
      const saleId = Number(lastInsertRowid);
      const insertItem = this.#db.prepare(
        'INSERT INTO sale_items (sale_id, product_id, name, price, cost, quantity) VALUES (?, ?, ?, ?, ?, ?)',
      );

      // 3. Reduce the stock. Collect the products this sale took to their low-stock level.
      const lowStock = [];
      for (const { product, quantity } of lines) {
        insertItem.run(saleId, product.id, product.name, product.price, product.cost, quantity);
        const after = this.#products.sell(product.id, quantity, saleId);
        const wasLow = product.tracksStock && product.stock <= product.minStock;
        if (after.low && !wasLow && !lowStock.some((p) => p.id === after.id)) lowStock.push(after);
      }
      return { sale: this.get(saleId), lowStock };
    });
  }

  get(id) {
    const sale = this.#db
      .prepare('SELECT id, created_at AS createdAt, total, payment, paid, change FROM sales WHERE id = ?')
      .get(id);
    if (!sale) return null;
    sale.items = this.#db
      .prepare('SELECT product_id AS productId, name, price, quantity FROM sale_items WHERE sale_id = ? ORDER BY id')
      .all(id);
    return sale;
  }

  // A summary of one day: revenue, number of sales, gross profit, payment types,
  // best sellers and the list of sales. day: "2026-11-28"
  daySummary(day) {
    const pattern = `${day}%`;
    const totals = this.#db
      .prepare(
        `SELECT COUNT(*) AS count, COALESCE(SUM(total), 0) AS revenue,
                COALESCE(SUM(CASE WHEN payment = 'cash' THEN total END), 0) AS cash,
                COALESCE(SUM(CASE WHEN payment = 'card' THEN total END), 0) AS card
           FROM sales WHERE created_at LIKE ?`,
      )
      .get(pattern);
    const { profit } = this.#db
      .prepare(
        `SELECT COALESCE(SUM((i.price - i.cost) * i.quantity), 0) AS profit
           FROM sale_items i JOIN sales s ON s.id = i.sale_id WHERE s.created_at LIKE ?`,
      )
      .get(pattern);
    const topProducts = this.#db
      .prepare(
        `SELECT i.product_id AS productId, i.name, SUM(i.quantity) AS quantity, SUM(i.price * i.quantity) AS revenue
           FROM sale_items i JOIN sales s ON s.id = i.sale_id
          WHERE s.created_at LIKE ?
          GROUP BY i.product_id, i.name ORDER BY revenue DESC LIMIT 8`,
      )
      .all(pattern);
    const sales = this.#db
      .prepare(
        `SELECT s.id, s.created_at AS createdAt, s.total, s.payment,
                (SELECT SUM(quantity) FROM sale_items WHERE sale_id = s.id) AS itemCount
           FROM sales s WHERE s.created_at LIKE ? ORDER BY s.created_at DESC, s.id DESC`,
      )
      .all(pattern);
    return { day, ...totals, profit, topProducts, sales };
  }
}
