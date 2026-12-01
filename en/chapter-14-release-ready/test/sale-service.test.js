// sale-service.test.js — Tests for the sale and stock rules (Chapter 13.15).
//
// As in Chapter 12, before each test we open a brand new database that
// lives only in memory (":memory:"). The services do not depend on
// Electron, so the tests run in plain Node.js.

import { beforeEach, describe, expect, it } from 'vitest';

import { openDatabase } from '../src/main/database.js';
import { ProductService } from '../src/main/product-service.js';
import { SaleService } from '../src/main/sale-service.js';
import { today } from '../src/shared/money.js';

let products;
let sales;
let notebook; // Price 4500 cents, stock 10, low-stock level 3
let copy; // Photocopy: a service, no stock tracking

beforeEach(() => {
  const db = openDatabase(':memory:');
  products = new ProductService(db);
  sales = new SaleService(db, products);
  notebook = products.save({ barcode: '8690000000011', name: 'Notebook', price: 4500, cost: 2900, stock: 10, minStock: 3 });
  copy = products.save({ name: 'Photocopy', price: 200, cost: 60, tracksStock: false });
});

const sell = (items, payment = 'cash', paid) =>
  sales.complete({ items: items.map(([product, quantity]) => ({ productId: product.id, quantity })), payment, paid });

describe('sale', () => {
  it('works out the total from the prices in the database and reduces stock', () => {
    const { sale } = sell([[notebook, 2], [copy, 5]], 'cash', 20_000);

    expect(sale.total).toBe(2 * 4500 + 5 * 200);
    expect(sale.change).toBe(20_000 - 10_000);
    expect(products.get(notebook.id).stock).toBe(8);
    expect(products.get(copy.id).stock).toBe(0); // A service's stock does not change
  });

  it('records every stock change as a movement', () => {
    const { sale } = sell([[notebook, 2]], 'card');

    const [last, first] = products.movements({ productId: notebook.id });
    expect(first).toMatchObject({ kind: 'initial', quantity: 10, stock: 10 });
    expect(last).toMatchObject({ kind: 'sale', quantity: -2, stock: 8, saleId: sale.id });
  });

  it('reports a product that runs low with this sale, but not one that was already low', () => {
    const first = sell([[notebook, 7]], 'card'); // 10 -> 3: reached the low-stock level
    const second = sell([[notebook, 1]], 'card'); // 3 -> 2: was already low

    expect(first.lowStock.map((p) => p.name)).toEqual(['Notebook']);
    expect(second.lowStock).toEqual([]);
  });

  it('refuses the sale when the cash received is less than the total', () => {
    expect(() => sell([[notebook, 1]], 'cash', 4000)).toThrow(expect.objectContaining({ key: 'errors.notEnoughPaid' }));
  });
});

// The test the book walks through step by step: if a sale fails halfway,
// nothing must change. The cart has two products; there is not enough of
// the second. The first product's stock must not have gone down either,
// and no sale record may exist.
describe('a sale that fails halfway', () => {
  it('changes no table at all', () => {
    const pen = products.save({ name: 'Pen', price: 1200, stock: 1 });

    expect(() => sell([[notebook, 2], [pen, 3]], 'card')).toThrow(
      expect.objectContaining({ key: 'errors.outOfStock', params: { name: 'Pen', stock: 1 } }),
    );

    expect(products.get(notebook.id).stock).toBe(10);
    expect(products.get(pen.id).stock).toBe(1);
    expect(sales.daySummary(today()).count).toBe(0);
    expect(products.movements({ productId: notebook.id })).toHaveLength(1); // Only the opening stock
  });

  it('checks stock against the total when a product is on two lines', () => {
    expect(() => sell([[notebook, 6], [notebook, 6]], 'card')).toThrow(
      expect.objectContaining({ key: 'errors.outOfStock' }),
    );
    expect(products.get(notebook.id).stock).toBe(10);
  });
});

describe('stock', () => {
  it('a delivery adds stock, a count records the difference', () => {
    products.receive({ productId: notebook.id, quantity: 20, note: 'Invoice 12' });
    const counted = products.adjust({ productId: notebook.id, stock: 27, note: 'Count' });

    expect(counted.stock).toBe(27);
    const [adjust, purchase] = products.movements({ productId: notebook.id });
    expect(purchase).toMatchObject({ kind: 'purchase', quantity: 20, stock: 30 });
    expect(adjust).toMatchObject({ kind: 'adjust', quantity: -3, stock: 27 });
  });

  it('two products cannot share a barcode', () => {
    expect(() => products.save({ barcode: '8690000000011', name: 'Another notebook', price: 100 })).toThrow(
      expect.objectContaining({ key: 'errors.duplicateBarcode' }),
    );
  });

  it('a removed product leaves the list but stays in old sales', () => {
    const { sale } = sell([[notebook, 1]], 'card');
    products.deactivate(notebook.id);

    expect(products.list().map((p) => p.name)).toEqual(['Photocopy']);
    expect(sales.get(sale.id).items[0].name).toBe('Notebook');
  });
});

describe('end-of-day report', () => {
  it('works out revenue, payment types and gross profit', () => {
    sell([[notebook, 2]], 'cash', 10_000);
    sell([[copy, 10]], 'card');

    const summary = sales.daySummary(today());
    expect(summary).toMatchObject({ count: 2, revenue: 11_000, cash: 9000, card: 2000 });
    expect(summary.profit).toBe(2 * (4500 - 2900) + 10 * (200 - 60));
    expect(summary.topProducts[0].name).toBe('Notebook');
  });
});
