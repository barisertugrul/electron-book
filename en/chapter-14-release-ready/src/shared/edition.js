// edition.js — Defaults for this edition of the book.
//
// The app knows two languages (the locales/ folder). If the user has not
// chosen one in Settings, the system language is used; if that is unknown
// too, the default here. The currency depends on the shop, not the language.

export const EDITION = {
  defaultLanguage: 'en',
  currency: 'USD',
};
