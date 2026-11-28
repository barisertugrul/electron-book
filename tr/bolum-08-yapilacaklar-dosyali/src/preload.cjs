const { contextBridge, ipcRenderer, webUtils } = require('electron');

// Ana süreçten gelen bir kanalı dinleyen, dinlemeyi bırakma fonksiyonu
// döndüren küçük yardımcı.
function subscribe(channel, callback) {
  const listener = (_event, data) => callback(data);
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
}

contextBridge.exposeInMainWorld('todo', {
  platform: process.platform, // Başlık çubuğu yerleşimi için

  listTasks: () => ipcRenderer.invoke('tasks:list'),
  getDocumentState: () => ipcRenderer.invoke('document:get-state'),
  addTask: (title) => ipcRenderer.send('tasks:add', title),
  toggleTask: (id) => ipcRenderer.send('tasks:toggle', id),
  clearCompleted: () => ipcRenderer.send('tasks:clear-completed'),
  showTaskMenu: (id) => ipcRenderer.send('tasks:show-context-menu', id),
  showAppMenu: (position) => ipcRenderer.send('menu:show-app-menu', position),

  // 8.5 Sürükle-bırak: bırakılan File nesnesinin diskteki yolu.
  // webUtils yalnızca preload'da kullanılabilir.
  getPathForFile: (file) => webUtils.getPathForFile(file),
  openDroppedFile: (filePath) => ipcRenderer.invoke('file:open-dropped', filePath),

  onTasksChanged: (callback) => subscribe('tasks:changed', callback),
  onDocumentChanged: (callback) => subscribe('document:changed', callback),
  onFocusNewTask: (callback) => subscribe('menu:focus-new-task', callback),
});
