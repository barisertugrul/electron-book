// İşleyici süreç: bu dosya pencerenin içindeki sayfada çalışır.
// Burada Node.js yoktur; sıradan bir web sayfası gibi davranırız.

const PLATFORM_NAMES = {
  win32: 'Windows',
  darwin: 'macOS',
  linux: 'Linux',
};

// Ana süreç, sayfanın adresine ?platform=... ekledi. Onu adresten okuyoruz.
const params = new URLSearchParams(window.location.search);
const platform = params.get('platform');

const label = document.querySelector('#platform-name');
label.textContent = PLATFORM_NAMES[platform] ?? 'bilinmeyen bir sistem';
