// shared.test.js — Barkod çözümleme, para ve dil dosyalarının testleri.

import { describe, expect, it } from 'vitest';

import { parseScan } from '../src/shared/barcode.js';
import { DICTIONARIES, createT, pickLanguage } from '../src/shared/i18n.js';
import { formatAmount, parseAmount } from '../src/shared/money.js';

describe('parseScan', () => {
  it('barkodu, adetli barkodu ve ürün adını ayırır', () => {
    expect(parseScan('8690000000011')).toEqual({ quantity: 1, query: '8690000000011', isBarcode: true });
    expect(parseScan('3*8690000000011')).toEqual({ quantity: 3, query: '8690000000011', isBarcode: true });
    expect(parseScan('2x defter')).toEqual({ quantity: 2, query: 'defter', isBarcode: false });
    expect(parseScan('0*8690000000011')).toBeNull();
  });
});

describe('para', () => {
  it('iki dilin yazımını kuruşa çevirir', () => {
    expect(parseAmount('1.250,50', 'tr')).toBe(125_050);
    expect(parseAmount('1,250.50', 'en')).toBe(125_050);
    expect(parseAmount('12,345', 'tr')).toBeNull(); // Üç ondalık hane olmaz
    expect(formatAmount(125_050, 'tr')).toBe('1250,50');
  });
});

describe('dil dosyaları', () => {
  // Bir dile eklenen her anahtar diğerinde de olmalı; yoksa o dilde
  // ekranda "pos.total" gibi bir anahtar görünür.
  it('iki dilde aynı anahtarlar var', () => {
    expect(Object.keys(DICTIONARIES.en).sort()).toEqual(Object.keys(DICTIONARIES.tr).sort());
  });

  it('metindeki {yer tutucular} iki dilde aynı', () => {
    const names = (text) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
    for (const key of Object.keys(DICTIONARIES.tr)) {
      expect(names(DICTIONARIES.en[key]), key).toEqual(names(DICTIONARIES.tr[key]));
    }
  });

  it('kaydedilen dili, yoksa sistemin dilini seçer', () => {
    expect(pickLanguage('en', 'tr-TR')).toBe('en');
    expect(pickLanguage('', 'en-GB')).toBe('en');
    expect(pickLanguage('', 'de-DE')).toBe('tr'); // Bilinmeyen dil: baskının varsayılanı
    expect(createT('tr')('pos.lastSale', { id: 7 })).toBe('Son satış #7');
  });
});
