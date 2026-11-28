const { contextBridge, ipcRenderer } = require('electron');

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
  addTask: (title) => ipcRenderer.send('tasks:add', title),
  toggleTask: (id) => ipcRenderer.send('tasks:toggle', id),
  clearCompleted: () => ipcRenderer.send('tasks:clear-completed'),
  showTaskMenu: (id) => ipcRenderer.send('tasks:show-context-menu', id),
  showAppMenu: (position) => ipcRenderer.send('menu:show-app-menu', position),

  onTasksChanged: (callback) => subscribe('tasks:changed', callback),
  onFocusNewTask: (callback) => subscribe('menu:focus-new-task', callback),
});
