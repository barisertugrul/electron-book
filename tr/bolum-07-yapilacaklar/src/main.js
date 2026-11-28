import { app, BrowserWindow, Menu, ipcMain, nativeTheme } from 'electron';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import { buildAppMenu, buildTaskContextMenu } from './menu.js';
import { addTask, clearCompleted, removeTask, toggleTask } from './tasks.js';

const INDEX_HTML = path.join(import.meta.dirname, 'renderer', 'index.html');
const PRELOAD = path.join(import.meta.dirname, 'preload.cjs');
const isMac = process.platform === 'darwin';

let mainWindow = null;

// Uygulamanın verisi ana süreçte durur. İşleyici yalnızca gösterir ve
// "şunu yap" der; listeyi değiştiren her şey setTasks'tan geçer.
let tasks = [];

function setTasks(nextTasks) {
  tasks = nextTasks;
  mainWindow?.webContents.send('tasks:changed', tasks);
}

// Menülerin ve IPC'nin ortak kullandığı eylemler.
const actions = {
  addTask: (title) => setTasks(addTask(tasks, title)),
  toggleTask: (id) => setTasks(toggleTask(tasks, id)),
  removeTask: (id) => setTasks(removeTask(tasks, id)),
  clearCompleted: () => setTasks(clearCompleted(tasks)),
  focusNewTask: () => mainWindow?.webContents.send('menu:focus-new-task'),
  setTheme: (source) => {
    nativeTheme.themeSource = source; // 'system', 'light' veya 'dark'
  },
};

// --- 7.7 Özel başlık çubuğu ------------------------------------------------
// Windows ve Linux'ta pencere düğmelerini (küçült, büyüt, kapat) Electron
// çizer; renklerini temaya göre biz veririz.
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
    title: 'Yapılacaklar',
    show: false,
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#16181d' : '#f5f6f8',
    // İşletim sisteminin başlık çubuğunu gizle, yerine kendimizinkini çiz.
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

// Tema değişince (menüden ya da işletim sisteminden) pencere düğmelerinin
// renklerini de güncelle. Sayfanın renkleri CSS ile kendiliğinden değişir.
nativeTheme.on('updated', () => {
  if (mainWindow && !isMac) mainWindow.setTitleBarOverlay(titleBarOverlay());
});

// --- IPC ---------------------------------------------------------------------
function isTrustedSender(event) {
  return event.senderFrame?.url === pathToFileURL(INDEX_HTML).href;
}

function registerIpcHandlers() {
  ipcMain.handle('tasks:list', (event) => (isTrustedSender(event) ? tasks : []));

  // İşleyiciden gelen komutlar: cevap beklemezler. Sonuç, setTasks'ın
  // gönderdiği "tasks:changed" mesajıyla geri döner.
  const commands = {
    'tasks:add': (title) => actions.addTask(String(title)),
    'tasks:toggle': (id) => actions.toggleTask(String(id)),
    'tasks:clear-completed': () => actions.clearCompleted(),
    'tasks:show-context-menu': (id) => {
      const task = tasks.find((t) => t.id === id);
      if (task) buildTaskContextMenu(task, actions).popup({ window: mainWindow });
    },
    // Başlık çubuğundaki ☰ düğmesi: uygulama menüsünü düğmenin altında aç.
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
  // Örnek görevlerle başlayalım; Bölüm 8'de liste diske kaydedilecek.
  tasks = ['Kitabın 7. bölümünü bitir', 'Kırtasiyeden defter al', 'Menüleri dene']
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
