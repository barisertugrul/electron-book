// settings-service.js — Shop settings (language, shop name, printer...).
//
// We keep the settings in the database, so a backup includes them too.
// Each setting has a default and a check: if the renderer sends an unknown
// key or a value of the wrong type, we reject it.

import { AppError } from './errors.js';

const RULES = {
  language: { fallback: '', check: (v) => ['', 'tr', 'en'].includes(v) }, // '': the system language
  shopName: { fallback: '', check: (v) => typeof v === 'string' && v.length <= 60 },
  receiptFooter: { fallback: '', check: (v) => typeof v === 'string' && v.length <= 120 },
  printer: { fallback: '', check: (v) => typeof v === 'string' && v.length <= 200 }, // '': save as PDF
  paperWidth: { fallback: 58, check: (v) => v === 58 || v === 80 }, // Receipt paper: 57/58 mm or 80 mm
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

  // patch: { shopName: 'Pencil Box Stationery', autoPrint: true }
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
