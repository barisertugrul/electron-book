// Güvenlik kararlarını veren küçük, saf fonksiyonlar. Electron'a bağlı
// olmadıkları için düz Node.js ile test edilebilirler (test/security.test.js).
import path from 'node:path';

// Uygulamanın kendi sayfaları bu adresten yüklenir (bkz. 6.6).
export const APP_SCHEME = 'app';
export const APP_HOST = 'bundle';
export const APP_ORIGIN = `${APP_SCHEME}://${APP_HOST}`;

// Varsayılan tarayıcıda açılmasına izin verdiğimiz siteler (izin listesi).
export const EXTERNAL_HOSTS = ['www.electronjs.org', 'github.com'];

// Adres bizim uygulamamızın bir sayfası mı?
// Not: Özel şemalarda URL.origin "null" döner; bu yüzden protokolü ve
// sunucu adını ayrı ayrı karşılaştırıyoruz.
export function isAppUrl(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === `${APP_SCHEME}:` && parsed.host === APP_HOST;
  } catch {
    return false; // Adres olarak bile okunamıyorsa kesinlikle değil.
  }
}

// Bu adres kullanıcının tarayıcısında açılabilir mi?
// Yalnızca https ve yalnızca izin listesindeki siteler.
export function isSafeExternalUrl(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && EXTERNAL_HOSTS.includes(parsed.hostname);
  } catch {
    return false;
  }
}

// app://bundle/... adresini diskteki bir dosya yoluna çevirir.
// Sonuç rootDir klasörünün dışına çıkıyorsa (../../ hilesi) null döner.
export function resolveAppFile(rootDir, url) {
  const { pathname } = new URL(url);
  const relative = decodeURIComponent(pathname).replace(/^\/+/, '');
  const filePath = path.resolve(rootDir, relative || 'index.html');
  const rootWithSep = path.resolve(rootDir) + path.sep;
  return filePath.startsWith(rootWithSep) ? filePath : null;
}
