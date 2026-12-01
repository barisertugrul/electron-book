// The preload must be CommonJS (the sandbox does not support ES module preloads).
// Because the extension is .cts, tsc compiles it to dist/preload.cjs using require.
import { contextBridge, ipcRenderer } from 'electron';

import type { InvokeChannels, MemoryUsage, SystemInfoApi } from './shared/types.js';

// ipcRenderer.invoke always returns Promise<any>. This wrapper gives back the
// channel's type from InvokeChannels.
function invoke<K extends keyof InvokeChannels>(channel: K): Promise<InvokeChannels[K]> {
  return ipcRenderer.invoke(channel);
}

// "satisfies": the object must match SystemInfoApi exactly; a missing or extra field is an error.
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
