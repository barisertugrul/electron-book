// edition.js — Kitabın bu baskısına özgü varsayılanlar.
//
// Uygulama iki dil bilir (locales/ klasörü). Kullanıcı Ayarlar'dan dil
// seçmediyse işletim sisteminin dili kullanılır; o da bilinmeyen bir dilse
// buradaki varsayılan. Para birimi dile değil işletmeye bağlıdır.

export const EDITION = {
  defaultLanguage: 'tr',
  currency: 'TRY',
};
