// money.js — Para, tarih ve saat yardımcıları.
//
// Tutarlar her yerde kuruş (sent) cinsinden tam sayıdır: 1250,50 TL -> 125050.
// Neden böyle olduğunu Bölüm 12'de görmüştük (0.1 + 0.2 sorunu).

const LOCALES = { tr: 'tr-TR', en: 'en-US' };

export function localeOf(language) {
  return LOCALES[language] ?? LOCALES.tr;
}

const formats = new Map(); // Intl nesnelerini her seferinde yeniden kurmayalım

export function formatMoney(cents, language, currency) {
  const key = `${language}-${currency}`;
  if (!formats.has(key)) {
    formats.set(key, new Intl.NumberFormat(localeOf(language), { style: 'currency', currency }));
  }
  return formats.get(key).format(cents / 100);
}

// Kullanıcının yazdığı tutarı kuruşa çevirir. Türkçede ondalık ayırıcı
// virgül ("12,50"), İngilizcede nokta ("12.50"). Geçersizse null.
export function parseAmount(text, language) {
  let value = String(text ?? '').replace(/[\s₺$€£]/g, '');
  value = language === 'tr' ? value.replaceAll('.', '').replace(',', '.') : value.replaceAll(',', '');
  if (!/^\d+(\.\d{1,2})?$/.test(value)) return null;
  return Math.round(Number(value) * 100);
}

// Kuruşu kutuya yazılacak metne çevirir: 125050 -> "1250,50" (TR) / "1250.50" (EN)
export function formatAmount(cents, language) {
  const text = (cents / 100).toFixed(2);
  return language === 'tr' ? text.replace('.', ',') : text;
}

const pad = (n) => String(n).padStart(2, '0');

// Yerel saatle "2026-11-28". Satışları gün gün raporlarken kullanılır.
export function today(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// Yerel saatle "2026-11-28 14:05:09". Veritabanına bu biçimde yazarız:
// metin olarak sıralanınca zaman sırasına da girer.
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
