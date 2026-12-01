// Preload CommonJS olmalı (sandbox ES modülü preload'u desteklemez). Dosya
// uzantısı .cts olduğu için tsc bunu dist/preload.cjs olarak, require ile çevirir.
import { contextBridge, ipcRenderer } from 'electron';

import type { InvokeChannels, MemoryUsage, SystemInfoApi } from './shared/types.js';

// ipcRenderer.invoke her zaman Promise<any> döndürür. Bu sarmalayıcı, kanalın
// InvokeChannels'taki türünü geri verir.
function invoke<K extends keyof InvokeChannels>(channel: K): Promise<InvokeChannels[K]> {
  return ipcRenderer.invoke(channel);
}

// "satisfies": nesne SystemInfoApi'ye tam uymalı; eksik ya da fazla alan hata verir.
const api = {
  getInfo: () => invoke('system:get-info'),
  getMemory: () => invoke('memory:get'),
  copyText: (text) => ipcRenderer.send('clipboard:write-text', text),
  onMemoryUpdate: (callback) => {
    const listener = (_event: Electron.IpcRendererEvent, usage: MemoryUsage) => callback(usage);
    ipcRenderer.on('memory:update', listener);
    return () => {
      ipcRenderer.removeListener('memory:update', listener);
    };
  },
} satisfies SystemInfoApi;

contextBridge.exposeInMainWorld('systemInfo', api);
