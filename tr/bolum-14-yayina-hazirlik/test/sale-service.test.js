// sale-service.test.js — Satış ve stok kurallarının testleri (Bölüm 13.15).
//
// Bölüm 12'deki gibi her testten önce bellekte duran (":memory:") yepyeni
// bir veritabanı açıyoruz. Servisler Electron'a bağlı olmadığı için testler
// düz Node.js ile çalışır.

import { beforeEach, describe, expect, it } from 'vitest';

import { openDatabase } from '../src/main/database.js';
import { ProductService } from '../src/main/product-service.js';
import { SaleService } from '../src/main/sale-service.js';
import { today } from '../src/shared/money.js';

let products;
let sales;
let notebook; // 45,00 ₺, stok 10, kritik seviye 3
let copy; // Fotokopi: hizmet, stok takibi yok

beforeEach(() => {
  const db = openDatabase(':memory:');
  products = new ProductService(db);
  sales = new SaleService(db, products);
  notebook = products.save({ barcode: '8690000000011', name: 'Defter', price: 4500, cost: 2900, stock: 10, minStock: 3 });
  copy = products.save({ name: 'Fotokopi', price: 200, cost: 60, tracksStock: false });
});

const sell = (items, payment = 'cash', paid) =>
  sales.complete({ items: items.map(([product, quantity]) => ({ productId: product.id, quantity })), payment, paid });

describe('satış', () => {
  it('toplamı veritabanındaki fiyattan hesaplar ve stoğu düşer', () => {
    const { sale } = sell([[notebook, 2], [copy, 5]], 'cash', 20_000);

    expect(sale.total).toBe(2 * 4500 + 5 * 200);
    expect(sale.change).toBe(20_000 - 10_000);
    expect(products.get(notebook.id).stock).toBe(8);
    expect(products.get(copy.id).stock).toBe(0); // Hizmette stok değişmez
  });

  it('her stok değişikliği bir hareket olarak kaydedilir', () => {
    const { sale } = sell([[notebook, 2]], 'card');

    const [last, first] = products.movements({ productId: notebook.id });
    expect(first).toMatchObject({ kind: 'initial', quantity: 10, stock: 10 });
    expect(last).toMatchObject({ kind: 'sale', quantity: -2, stock: 8, saleId: sale.id });
  });

  it('kritik seviyeye bu satışla inen ürünü bildirir, zaten aşağıdakini bildirmez', () => {
    const first = sell([[notebook, 7]], 'card'); // 10 -> 3: kritik seviyeye indi
    const second = sell([[notebook, 1]], 'card'); // 3 -> 2: zaten aşağıdaydı

    expect(first.lowStock.map((p) => p.name)).toEqual(['Defter']);
    expect(second.lowStock).toEqual([]);
  });

  it('alınan para toplamdan azsa satış yapılmaz', () => {
    expect(() => sell([[notebook, 1]], 'cash', 4000)).toThrow(expect.objectContaining({ key: 'errors.notEnoughPaid' }));
  });
});

// Kitapta adım adım anlatılan test: bir satış yarıda kalırsa hiçbir şey
// değişmemeli. Sepette iki ürün var; ikincisinin stoğu yetmiyor. Birinci
// ürünün stoğu da düşmemiş olmalı ve satış kaydı oluşmamalı.
describe('yarıda kalan satış', () => {
  it('hiçbir tabloyu değiştirmez', () => {
    const pen = products.save({ name: 'Kalem', price: 1200, stock: 1 });

    expect(() => sell([[notebook, 2], [pen, 3]], 'card')).toThrow(
      expect.objectContaining({ key: 'errors.outOfStock', params: { name: 'Kalem', stock: 1 } }),
    );

    expect(products.get(notebook.id).stock).toBe(10);
    expect(products.get(pen.id).stock).toBe(1);
    expect(sales.daySummary(today()).count).toBe(0);
    expect(products.movements({ productId: notebook.id })).toHaveLength(1); // Yalnızca açılış
  });

  it('aynı ürün iki satırdaysa stoğu toplam adede göre denetler', () => {
    expect(() => sell([[notebook, 6], [notebook, 6]], 'card')).toThrow(
      expect.objectContaining({ key: 'errors.outOfStock' }),
    );
    expect(products.get(notebook.id).stock).toBe(10);
  });
});

describe('stok', () => {
  it('mal girişi stoğu artırır, sayım farkı kaydeder', () => {
    products.receive({ productId: notebook.id, quantity: 20, note: 'Fatura 12' });
    const counted = products.adjust({ productId: notebook.id, stock: 27, note: 'Sayım' });

    expect(counted.stock).toBe(27);
    const [adjust, purchase] = products.movements({ productId: notebook.id });
    expect(purchase).toMatchObject({ kind: 'purchase', quantity: 20, stock: 30 });
    expect(adjust).toMatchObject({ kind: 'adjust', quantity: -3, stock: 27 });
  });

  it('aynı barkod iki ürüne verilemez', () => {
    expect(() => products.save({ barcode: '8690000000011', name: 'Başka defter', price: 100 })).toThrow(
      expect.objectContaining({ key: 'errors.duplicateBarcode' }),
    );
  });

  it('kaldırılan ürün listeden çıkar ama eski satışlarda kalır', () => {
    const { sale } = sell([[notebook, 1]], 'card');
    products.deactivate(notebook.id);

    expect(products.list().map((p) => p.name)).toEqual(['Fotokopi']);
    expect(sales.get(sale.id).items[0].name).toBe('Defter');
  });
});

describe('gün sonu raporu', () => {
  it('ciroyu, ödeme türlerini ve brüt kârı hesaplar', () => {
    sell([[notebook, 2]], 'cash', 10_000);
    sell([[copy, 10]], 'card');

    const summary = sales.daySummary(today());
    expect(summary).toMatchObject({ count: 2, revenue: 11_000, cash: 9000, card: 2000 });
    expect(summary.profit).toBe(2 * (4500 - 2900) + 10 * (200 - 60));
    expect(summary.topProducts[0].name).toBe('Defter');
  });
});
