const { contextBridge, ipcRenderer } = require('electron');

// Köprüden yalnızca gerekeni geçiriyoruz: ipcRenderer'ın kendisini değil,
// her biri tek bir kanala bağlı küçük fonksiyonları.
contextBridge.exposeInMainWorld('app', {
  getInfo: () => ipcRenderer.invoke('app:get-info'),
  openExternal: (url) => ipcRenderer.invoke('link:open-external', url),
});
