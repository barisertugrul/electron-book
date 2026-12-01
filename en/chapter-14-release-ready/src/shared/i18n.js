// i18n.js — Multiple languages (internationalization, i18n for short).
//
// Every text on screen has a key: t('nav.pos') -> "Checkout".
// The texts live in language files (locales/tr.js, locales/en.js). The main
// process uses the same files for menus, dialogs and notifications, and the
// renderer uses them for the UI.

import en from './locales/en.js';
import tr from './locales/tr.js';
import { EDITION } from './edition.js';

export const DICTIONARIES = { tr, en };
export const LANGUAGES = Object.keys(DICTIONARIES);

// Saved choice > system language > the edition's default.
// systemLocale is a value such as "tr-TR" or "en-US" from app.getLocale().
export function pickLanguage(saved, systemLocale = '') {
  if (LANGUAGES.includes(saved)) return saved;
  const system = systemLocale.slice(0, 2).toLowerCase();
  return LANGUAGES.includes(system) ? system : EDITION.defaultLanguage;
}

// Makes the translation function for a language. Placeholders such as {name}
// are filled from params: t('stock.saved', { name: 'Eraser', stock: 2 })
export function createT(language) {
  const dictionary = DICTIONARIES[language] ?? DICTIONARIES[EDITION.defaultLanguage];
  return (key, params = {}) => {
    const text = dictionary[key];
    if (text === undefined) return key; // A missing key should be easy to spot on screen
    return text.replace(/\{(\w+)\}/g, (match, name) => (name in params ? String(params[name]) : match));
  };
}
