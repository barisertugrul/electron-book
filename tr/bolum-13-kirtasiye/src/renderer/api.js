// api.js — Preload köprüsünün (window.shop) küçük bir sarmalayıcısı
// (Bölüm 12'deki gibi). Ana süreç { error } döndürürse gerçek bir hata
// fırlatır; bileşenlerde try/catch ile yakalarız.

async function call(name, ...args) {
  const result = await window.shop[name](...args);
  if (result && typeof result === 'object' && 'error' in result) throw new Error(result.error);
  return result;
}

// Abonelik fonksiyonları (onDataChanged...) ve pageReady sarılmaz;
// onları doğrudan window.shop üzerinden kullanırız.
export const api = Object.fromEntries(
  Object.keys(window.shop)
    .filter((name) => !name.startsWith('on') && name !== 'pageReady')
    .map((name) => [name, (...args) => call(name, ...args)]),
);
