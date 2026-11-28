// i18n.js — Çok dillilik (internationalization, kısaca i18n).
//
// Ekrandaki her metnin bir anahtarı vardır: t('pos.title') -> "Kasa".
// Metinler dil dosyalarında (locales/tr.js, locales/en.js) durur. Ana süreç
// menü, diyalog ve bildirimler için, işleyici arayüz için aynı dosyaları
// kullanır.

import en from './locales/en.js';
import tr from './locales/tr.js';
import { EDITION } from './edition.js';

export const DICTIONARIES = { tr, en };
export const LANGUAGES = Object.keys(DICTIONARIES);

// Kaydedilmiş seçim > işletim sisteminin dili > baskının varsayılanı.
// systemLocale, app.getLocale()'un döndürdüğü "tr-TR", "en-US" gibi bir değerdir.
export function pickLanguage(saved, systemLocale = '') {
  if (LANGUAGES.includes(saved)) return saved;
  const system = systemLocale.slice(0, 2).toLowerCase();
  return LANGUAGES.includes(system) ? system : EDITION.defaultLanguage;
}

// Bir dil için çeviri fonksiyonu üretir. Metindeki {name} gibi yerler
// params nesnesinden doldurulur: t('stock.low', { name: 'Silgi', stock: 2 })
export function createT(language) {
  const dictionary = DICTIONARIES[language] ?? DICTIONARIES[EDITION.defaultLanguage];
  return (key, params = {}) => {
    const text = dictionary[key];
    if (text === undefined) return key; // Eksik anahtar ekranda kendini belli etsin
    return text.replace(/\{(\w+)\}/g, (match, name) => (name in params ? String(params[name]) : match));
  };
}
