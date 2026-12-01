// preload.js — İşleyiciye açılan köprü: window.shop
//
// Bütün pencereler (kasa, ürün düzenleme, müşteri ekranı, fiş) aynı köprüyü
// kullanır. İşleyici ipcRenderer'ı göremez; yalnızca buradaki fonksiyonları.

import { contextBridge, ipcRenderer } from 'electron';

const invoke = (channel) => (...args) => ipcRenderer.invoke(channel, ...args);

// Ana süreçten gelen haberlere abone olmak için. Dönen fonksiyon aboneliği
// iptal eder (React'te useEffect'in temizlik fonksiyonu olarak kullanılır).
const subscribe = (channel) => (callback) => {
  const listener = (event, payload) => callback(payload);
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
};

// Müşteri ekranı kanalı (MessagePort). Ana süreçten gelen portu sayfaya
// window.postMessage ile iletiyoruz; contextBridge port nesnesini
// taşıyamaz, postMessage taşıyabilir.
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
