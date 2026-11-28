import { app, BrowserWindow, Menu, ipcMain, nativeTheme } from 'electron';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import { buildAppMenu, buildTaskContextMenu } from './menu.js';
import { addTask, clearCompleted, removeTask, toggleTask } from './tasks.js';

const INDEX_HTML = path.join(import.meta.dirname, 'renderer', 'index.html');
const PRELOAD = path.join(import.meta.dirname, 'preload.cjs');
const isMac = process.platform === 'darwin';

let mainWindow = null;

// The app's data lives in the main process. The renderer only displays it
// and says "do this"; everything that changes the list goes through setTasks.
let tasks = [];

function setTasks(nextTasks) {
  tasks = nextTasks;
  mainWindow?.webContents.send('tasks:changed', tasks);
}

// Actions shared by the menus and IPC.
const actions = {
  addTask: (title) => setTasks(addTask(tasks, title)),
  toggleTask: (id) => setTasks(toggleTask(tasks, id)),
  removeTask: (id) => setTasks(removeTask(tasks, id)),
  clearCompleted: () => setTasks(clearCompleted(tasks)),
  focusNewTask: () => mainWindow?.webContents.send('menu:focus-new-task'),
  setTheme: (source) => {
    nativeTheme.themeSource = source; // 'system', 'light' or 'dark'
  },
};

// --- 7.7 Custom title bar --------------------------------------------------
// On Windows and Linux, Electron draws the window buttons (minimize,
// maximize, close); we give them colors that match the theme.
function titleBarOverlay() {
  const dark = nativeTheme.shouldUseDarkColors;
  return {
    color: dark ? '#1f2228' : '#ffffff',
    symbolColor: dark ? '#e8e9ec' : '#1d2026',
    height: 40,
  };
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 520,
    height: 640,
    minWidth: 380,
    minHeight: 420,
    title: 'To-Do',
    show: false,
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#16181d' : '#f5f6f8',
    // Hide the operating system's title bar and draw our own instead.
    titleBarStyle: 'hidden',
    ...(isMac ? { trafficLightPosition: { x: 14, y: 12 } } : { titleBarOverlay: titleBarOverlay() }),
    webPreferences: {
      preload: PRELOAD,
    },
  });

  mainWindow.loadFile(INDEX_HTML);
  mainWindow.once('ready-to-show', () => mainWindow.show());
  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// When the theme changes (from the menu or the operating system), update the
// window button colors too. The page's colors change by themselves via CSS.
nativeTheme.on('updated', () => {
  if (mainWindow && !isMac) mainWindow.setTitleBarOverlay(titleBarOverlay());
});

// --- IPC ---------------------------------------------------------------------
function isTrustedSender(event) {
  return event.senderFrame?.url === pathToFileURL(INDEX_HTML).href;
}

function registerIpcHandlers() {
  ipcMain.handle('tasks:list', (event) => (isTrustedSender(event) ? tasks : []));

  // Commands from the renderer: they expect no answer. The result comes back
  // in the "tasks:changed" message that setTasks sends.
  const commands = {
    'tasks:add': (title) => actions.addTask(String(title)),
    'tasks:toggle': (id) => actions.toggleTask(String(id)),
    'tasks:clear-completed': () => actions.clearCompleted(),
    'tasks:show-context-menu': (id) => {
      const task = tasks.find((t) => t.id === id);
      if (task) buildTaskContextMenu(task, actions).popup({ window: mainWindow });
    },
    // The ☰ button in the title bar: open the app menu below the button.
    'menu:show-app-menu': (position) => {
      Menu.getApplicationMenu()?.popup({
        window: mainWindow,
        x: Math.round(Number(position?.x) || 0),
        y: Math.round(Number(position?.y) || 0),
      });
    },
  };

  for (const [channel, command] of Object.entries(commands)) {
    ipcMain.on(channel, (event, arg) => {
      if (isTrustedSender(event)) command(arg);
    });
  }
}

app.whenReady().then(() => {
  // Start with sample tasks; in Chapter 8 the list will be saved to disk.
  tasks = ['Finish chapter 7 of the book', 'Buy a notebook at the stationery shop', 'Try the menus']
    .reduce((list, title) => addTask(list, title), []);
  tasks = toggleTask(tasks, tasks[2].id);

  Menu.setApplicationMenu(buildAppMenu(actions));
  registerIpcHandlers();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (!isMac) app.quit();
});
