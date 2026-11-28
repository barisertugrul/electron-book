const { contextBridge, ipcRenderer } = require('electron');

// The app's single API layer: the page sees only window.systemInfo.
// Each function is tied to one channel; channel names use the "topic:action" form.
contextBridge.exposeInMainWorld('systemInfo', {
  // Request/response (invoke/handle): returns a Promise.
  getInfo: () => ipcRenderer.invoke('system:get-info'),
  getMemory: () => ipcRenderer.invoke('memory:get'),
  cloneTest: () => ipcRenderer.invoke('demo:clone-test'),

  // One-way (send/on): no answer is expected.
  copyText: (text) => ipcRenderer.send('clipboard:write-text', text),

  // Listening to messages from the main process. We give the page only the
  // data, not the event object, and return a function to stop listening.
  onMemoryUpdate: (callback) => {
    const listener = (_event, usage) => callback(usage);
    ipcRenderer.on('memory:update', listener);
    return () => ipcRenderer.removeListener('memory:update', listener);
  },
});
