// release.js — Yayın bilgileri: uygulamanın GitHub deposu.
//
// İki yerde kullanılır: forge.config.mjs yeni sürümü bu depoya yükler,
// ana süreçteki güncelleyici (updater.js) yeni sürümü buradan sorar.
// Kendi deponuzu açınca yalnızca bu iki satırı değiştirmeniz yeterli.

export const GITHUB_REPO = {
  owner: 'ornek-kullanici',
  name: 'kirtasiye',
};
