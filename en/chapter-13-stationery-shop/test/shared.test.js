// shared.test.js — Tests for barcode parsing, money and the language files.

import { describe, expect, it } from 'vitest';

import { parseScan } from '../src/shared/barcode.js';
import { DICTIONARIES, createT, pickLanguage } from '../src/shared/i18n.js';
import { formatAmount, parseAmount } from '../src/shared/money.js';

describe('parseScan', () => {
  it('tells a barcode, a barcode with a quantity and a product name apart', () => {
    expect(parseScan('8690000000011')).toEqual({ quantity: 1, query: '8690000000011', isBarcode: true });
    expect(parseScan('3*8690000000011')).toEqual({ quantity: 3, query: '8690000000011', isBarcode: true });
    expect(parseScan('2x notebook')).toEqual({ quantity: 2, query: 'notebook', isBarcode: false });
    expect(parseScan('0*8690000000011')).toBeNull();
  });
});

describe('money', () => {
  it('turns both languages’ notation into cents', () => {
    expect(parseAmount('1.250,50', 'tr')).toBe(125_050);
    expect(parseAmount('1,250.50', 'en')).toBe(125_050);
    expect(parseAmount('12,345', 'tr')).toBeNull(); // No three decimal places
    expect(formatAmount(125_050, 'tr')).toBe('1250,50');
  });
});

describe('language files', () => {
  // Every key added to one language must be in the other too; otherwise
  // a key such as "pos.total" shows up on screen in that language.
  it('both languages have the same keys', () => {
    expect(Object.keys(DICTIONARIES.en).sort()).toEqual(Object.keys(DICTIONARIES.tr).sort());
  });

  it('the {placeholders} in each text match in both languages', () => {
    const names = (text) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
    for (const key of Object.keys(DICTIONARIES.tr)) {
      expect(names(DICTIONARIES.en[key]), key).toEqual(names(DICTIONARIES.tr[key]));
    }
  });

  it('chooses the saved language, otherwise the system language', () => {
    expect(pickLanguage('tr', 'en-US')).toBe('tr');
    expect(pickLanguage('', 'tr-TR')).toBe('tr');
    expect(pickLanguage('', 'de-DE')).toBe('en'); // Unknown language: the edition's default
    expect(createT('en')('pos.lastSale', { id: 7 })).toBe('Last sale #7');
  });
});
