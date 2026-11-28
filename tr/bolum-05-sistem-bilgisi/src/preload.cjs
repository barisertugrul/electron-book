const { contextBridge, ipcRenderer } = require('electron');

// Uygulamanın tek API katmanı: sayfa yalnızca window.systemInfo'yu görür.
// Her fonksiyon tek bir kanala bağlı; kanal adları "konu:eylem" biçiminde.
contextBridge.exposeInMainWorld('systemInfo', {
  // İstek-yanıt (invoke/handle): Promise döndürür.
  getInfo: () => ipcRenderer.invoke('system:get-info'),
  getMemory: () => ipcRenderer.invoke('memory:get'),
  cloneTest: () => ipcRenderer.invoke('demo:clone-test'),

  // Tek yönlü (send/on): cevap beklenmez.
  copyText: (text) => ipcRenderer.send('clipboard:write-text', text),

  // Ana süreçten gelen mesajları dinlemek. Sayfaya olay nesnesini değil
  // yalnızca veriyi veriyoruz ve dinlemeyi bırakmak için bir fonksiyon
  // döndürüyoruz.
  onMemoryUpdate: (callback) => {
    const listener = (_event, usage) => callback(usage);
    ipcRenderer.on('memory:update', listener);
    return () => ipcRenderer.removeListener('memory:update', listener);
  },
});
