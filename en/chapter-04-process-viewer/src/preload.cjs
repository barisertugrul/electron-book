// PRELOAD SCRIPT: runs in every window just before the page loads.
// Because the sandbox is on, only require('electron') and a limited
// process object are available. That is why the file is CommonJS (.cjs).
const { contextBridge, ipcRenderer } = require('electron');

// This line goes to the window's Console tab, not to the terminal.
console.log(`[preload] process.type = ${process.type}, sandbox = ${process.sandboxed}`);

// This is the only object we expose to the page: window.processInfo
contextBridge.exposeInMainWorld('processInfo', {
  // Plain data: version information and the operating system
  versions: {
    electron: process.versions.electron,
    chrome: process.versions.chrome,
    node: process.versions.node,
  },
  platform: process.platform,

  // Functions: they ask the main process for something and return a Promise.
  listProcesses: () => ipcRenderer.invoke('processes:list'),
  openWindow: () => ipcRenderer.invoke('window:open'),
});
