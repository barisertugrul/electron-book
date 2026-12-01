// settings-service.js — İşletme ayarları (dil, işletme adı, yazıcı...).
//
// Ayarları veritabanında tutuyoruz; böylece yedek alındığında ayarlar da
// yedeğe girer. Her ayarın bir varsayılanı ve bir denetimi var: işleyiciden
// bilinmeyen bir anahtar ya da yanlış türde bir değer gelirse reddederiz.

import { AppError } from './errors.js';

const RULES = {
  language: { fallback: '', check: (v) => ['', 'tr', 'en'].includes(v) }, // '': sistemin dili
  shopName: { fallback: '', check: (v) => typeof v === 'string' && v.length <= 60 },
  receiptFooter: { fallback: '', check: (v) => typeof v === 'string' && v.length <= 120 },
  printer: { fallback: '', check: (v) => typeof v === 'string' && v.length <= 200 }, // '': PDF olarak kaydet
  paperWidth: { fallback: 58, check: (v) => v === 58 || v === 80 }, // Fiş kâğıdı: 57/58 mm ya da 80 mm
  autoPrint: { fallback: false, check: (v) => typeof v === 'boolean' },
  lowStockAlerts: { fallback: true, check: (v) => typeof v === 'boolean' },
};

export class SettingsService {
  #db;

  constructor(db) {
    this.#db = db;
  }

  getAll() {
    const rows = this.#db.prepare('SELECT key, value FROM settings').all();
    const saved = Object.fromEntries(rows.map((row) => [row.key, JSON.parse(row.value)]));
    return Object.fromEntries(
      Object.entries(RULES).map(([key, rule]) => [key, key in saved ? saved[key] : rule.fallback]),
    );
  }

  // patch: { shopName: 'Kalem Kırtasiye', autoPrint: true }
  update(patch) {
    const entries = Object.entries(patch ?? {});
    for (const [key, value] of entries) {
      if (!RULES[key]?.check(value)) throw new AppError('errors.invalidSetting', { key });
    }
    const save = this.#db.prepare(
      'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value',
    );
    for (const [key, value] of entries) save.run(key, JSON.stringify(value));
    return this.getAll();
  }
}
