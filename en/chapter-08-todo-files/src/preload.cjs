const { contextBridge, ipcRenderer, webUtils } = require('electron');

// A small helper that listens to a channel from the main process and
// returns a function to stop listening.
function subscribe(channel, callback) {
  const listener = (_event, data) => callback(data);
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
}

contextBridge.exposeInMainWorld('todo', {
  platform: process.platform, // For the title bar layout

  listTasks: () => ipcRenderer.invoke('tasks:list'),
  getDocumentState: () => ipcRenderer.invoke('document:get-state'),
  addTask: (title) => ipcRenderer.send('tasks:add', title),
  toggleTask: (id) => ipcRenderer.send('tasks:toggle', id),
  clearCompleted: () => ipcRenderer.send('tasks:clear-completed'),
  showTaskMenu: (id) => ipcRenderer.send('tasks:show-context-menu', id),
  showAppMenu: (position) => ipcRenderer.send('menu:show-app-menu', position),

  // 8.5 Drag and drop: the path on disk of the dropped File object.
  // webUtils is only available in the preload.
  getPathForFile: (file) => webUtils.getPathForFile(file),
  openDroppedFile: (filePath) => ipcRenderer.invoke('file:open-dropped', filePath),

  onTasksChanged: (callback) => subscribe('tasks:changed', callback),
  onDocumentChanged: (callback) => subscribe('document:changed', callback),
  onFocusNewTask: (callback) => subscribe('menu:focus-new-task', callback),
});
