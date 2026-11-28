// PRELOAD BETİĞİ: her pencerede, sayfa yüklenmeden hemen önce çalışır.
// Sandbox açık olduğu için yalnızca require('electron') ve sınırlı bir
// process nesnesi kullanılabilir. Bu yüzden dosya CommonJS (.cjs).
const { contextBridge, ipcRenderer } = require('electron');

// Bu satır uçbirime değil, pencerenin Console sekmesine düşer.
console.log(`[preload] process.type = ${process.type}, sandbox = ${process.sandboxed}`);

// Sayfaya yalnızca bu nesneyi açıyoruz: window.processInfo
contextBridge.exposeInMainWorld('processInfo', {
  // Düz veri: sürüm bilgileri ve işletim sistemi
  versions: {
    electron: process.versions.electron,
    chrome: process.versions.chrome,
    node: process.versions.node,
  },
  platform: process.platform,

  // Fonksiyonlar: ana süreçten bir şey isterler ve Promise döndürürler.
  listProcesses: () => ipcRenderer.invoke('processes:list'),
  openWindow: () => ipcRenderer.invoke('window:open'),
});
