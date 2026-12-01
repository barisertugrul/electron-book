// preload.js — The bridge opened to the renderer: window.shop
//
// Every window (checkout, product editor, customer display, receipt) uses the
// same bridge. The renderer cannot see ipcRenderer, only the functions here.

import { contextBridge, ipcRenderer } from 'electron';

const invoke = (channel) => (...args) => ipcRenderer.invoke(channel, ...args);

// For subscribing to news from the main process. The returned function cancels
// the subscription (in React it serves as useEffect's cleanup function).
const subscribe = (channel) => (callback) => {
  const listener = (event, payload) => callback(payload);
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
};

// The customer display channel (MessagePort). We pass the port from the main
// process on to the page with window.postMessage; contextBridge cannot carry
// a port object, but postMessage can.
ipcRenderer.on('display:port', (event) => {
  window.postMessage('display:port', '*', event.ports);
});

contextBridge.exposeInMainWorld('shop', {
  info: invoke('app:info'),
  getSettings: invoke('settings:get'),
  updateSettings: invoke('settings:update'),
  listPrinters: invoke('printers:list'),

  listProducts: invoke('products:list'),
  getProduct: invoke('products:get'),
  categories: invoke('products:categories'),
  suggest: invoke('products:suggest'),
  findBarcode: invoke('products:find-barcode'),
  openEditor: invoke('products:open-editor'),
  saveProduct: invoke('products:save'),
  removeProduct: invoke('products:deactivate'),
  loadDemo: invoke('products:load-demo'),

  receiveStock: invoke('stock:receive'),
  adjustStock: invoke('stock:adjust'),
  movements: invoke('stock:movements'),

  completeSale: invoke('sales:complete'),
  getSale: invoke('sales:get'),
  daySummary: invoke('sales:day'),
  printReceipt: invoke('sales:print'),
  showLastFile: invoke('files:show-last'),

  createBackup: invoke('backup:create'),
  restoreBackup: invoke('backup:restore'),

  version: invoke('app:version'),
  updateStatus: invoke('updates:status'),
  checkUpdates: invoke('updates:check'),
  installUpdate: invoke('updates:install'),
  openLogs: invoke('logs:open'),

  openDisplay: invoke('display:open'),
  closeWindow: invoke('window:close'),
  pageReady: () => ipcRenderer.send('page:ready'),

  onDataChanged: subscribe('data:changed'),
  onSettingsChanged: subscribe('settings:changed'),
  onDisplayClosed: subscribe('display:closed'),
  onUpdatesChanged: subscribe('updates:changed'),
  onNavigate: subscribe('navigate'),
});
