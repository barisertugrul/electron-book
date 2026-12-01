// money.js — Money, date and time helpers.
//
// Amounts are always whole numbers of cents: $1,250.50 -> 125050.
// We saw why in Chapter 12 (the 0.1 + 0.2 problem).

const LOCALES = { tr: 'tr-TR', en: 'en-US' };

export function localeOf(language) {
  return LOCALES[language] ?? LOCALES.tr;
}

const formats = new Map(); // Do not build the Intl objects again every time

export function formatMoney(cents, language, currency) {
  const key = `${language}-${currency}`;
  if (!formats.has(key)) {
    formats.set(key, new Intl.NumberFormat(localeOf(language), { style: 'currency', currency }));
  }
  return formats.get(key).format(cents / 100);
}

// Turns an amount typed by the user into cents. Turkish uses a comma as
// the decimal separator ("12,50"), English a dot ("12.50"). null if invalid.
export function parseAmount(text, language) {
  let value = String(text ?? '').replace(/[\s₺$€£]/g, '');
  value = language === 'tr' ? value.replaceAll('.', '').replace(',', '.') : value.replaceAll(',', '');
  if (!/^\d+(\.\d{1,2})?$/.test(value)) return null;
  return Math.round(Number(value) * 100);
}

// Turns cents into text for an input box: 125050 -> "1250,50" (TR) / "1250.50" (EN)
export function formatAmount(cents, language) {
  const text = (cents / 100).toFixed(2);
  return language === 'tr' ? text.replace('.', ',') : text;
}

const pad = (n) => String(n).padStart(2, '0');

// "2026-11-28" in local time. Used for the day-by-day sales report.
export function today(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// "2026-11-28 14:05:09" in local time. We store it this way in the database:
// sorted as text, it is also in time order.
export function timestamp(date = new Date()) {
  return `${today(date)} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

export function isValidDay(text) {
  if (typeof text !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const date = new Date(`${text}T00:00:00`);
  return !Number.isNaN(date.getTime()) && today(date) === text;
}

// "2026-11-28 14:05:09" -> "28.11.2026 14:05" (TR) / "11/28/2026, 2:05 PM" (EN)
export function formatDateTime(stamp, language) {
  const date = new Date(stamp.replace(' ', 'T'));
  return date.toLocaleString(localeOf(language), { dateStyle: 'short', timeStyle: 'short' });
}

export function formatTime(stamp, language) {
  const date = new Date(stamp.replace(' ', 'T'));
  return date.toLocaleTimeString(localeOf(language), { hour: '2-digit', minute: '2-digit' });
}

export function formatDay(day, language) {
  return new Date(`${day}T00:00:00`).toLocaleDateString(localeOf(language), { dateStyle: 'long' });
}
