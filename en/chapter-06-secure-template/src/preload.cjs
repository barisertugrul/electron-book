const { contextBridge, ipcRenderer } = require('electron');

// We pass only what is needed across the bridge: not ipcRenderer itself,
// but small functions, each tied to a single channel.
contextBridge.exposeInMainWorld('app', {
  getInfo: () => ipcRenderer.invoke('app:get-info'),
  openExternal: (url) => ipcRenderer.invoke('link:open-external', url),
});
