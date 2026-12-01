// errors.js — Kullanıcıya gösterilecek hatalar.
//
// Servisler hangi dilin seçili olduğunu bilmez; hata mesajı yerine bir dil
// anahtarı fırlatırlar: new AppError('errors.outOfStock', { name: 'Silgi' }).
// IPC katmanı bu anahtarı o anki dile çevirip işleyiciye gönderir.

export class AppError extends Error {
  constructor(key, params = {}) {
    super(key);
    this.name = 'AppError';
    this.key = key;
    this.params = params;
  }
}
