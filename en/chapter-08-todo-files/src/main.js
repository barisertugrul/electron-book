import { app, BrowserWindow, Menu, dialog, ipcMain, nativeTheme, shell } from 'electron';
import { readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import {
  describeFileError,
  getFileKind,
  LIST_EXTENSIONS,
  MAX_FILE_SIZE,
  parseList,
  parseTextList,
  serializeList,
  TEXT_EXTENSIONS,
  toMarkdown,
} from './list-file.js';
import { buildAppMenu, buildTaskContextMenu } from './menu.js';
import { getSettingsPath, loadSettings, saveSettings } from './store.js';
import { addTask, clearCompleted, removeTask, toggleTask } from './tasks.js';

const INDEX_HTML = path.join(import.meta.dirname, 'renderer', 'index.html');
const PRELOAD = path.join(import.meta.dirname, 'preload.cjs');
const isMac = process.platform === 'darwin';
const APP_NAME = 'To-Do';

const OPEN_FILTERS = [
  { name: 'Task lists and text files', extensions: [...LIST_EXTENSIONS, ...TEXT_EXTENSIONS] },
  { name: 'Task lists', extensions: LIST_EXTENSIONS },
  { name: 'Text files', extensions: TEXT_EXTENSIONS },
];

let mainWindow = null;
let settings = null;
let tasks = [];

// The state of the open list. The file path stays in the main process (as in Chapter 9).
const doc = {
  filePath: null, // null for a new list that has not been saved yet
  isDirty: false, // Are there unsaved changes?
  allowClose: false, // Did the user say "don't save, close"?
};

// --- State ---------------------------------------------------------------------

function getDisplayName() {
  return doc.filePath ? path.basename(doc.filePath) : 'Untitled list';
}

// The summary sent to the renderer: only the file name, not the full path.
function getDocumentState() {
  return { fileName: getDisplayName(), isDirty: doc.isDirty };
}

// Keeps the window title and the page's title bar up to date.
function updateDocumentState() {
  if (!mainWindow) return;
  const mark = doc.isDirty ? '• ' : '';
  mainWindow.setTitle(`${mark}${getDisplayName()} — ${APP_NAME}`);
  mainWindow.setDocumentEdited(doc.isDirty); // macOS: a dot in the close button
  mainWindow.webContents.send('document:changed', getDocumentState());
}

// Everything that changes the list goes through here. Every change the user
// makes marks the document as "unsaved".
function setTasks(nextTasks, { dirty = true } = {}) {
  tasks = nextTasks;
  if (dirty) doc.isDirty = true;
  mainWindow?.webContents.send('tasks:changed', tasks);
  updateDocumentState();
}

// A clean start with a new document (new list, after opening or saving).
function resetDocument(filePath, nextTasks = tasks) {
  doc.filePath = filePath;
  doc.isDirty = false;
  setTasks(nextTasks, { dirty: false });
  if (filePath) {
    app.addRecentDocument(filePath); // Windows jump list, macOS Dock menu
    updateSettings({ lastFile: filePath });
  }
}

async function updateSettings(changes) {
  settings = { ...settings, ...changes };
  try {
    await saveSettings(settings);
  } catch (error) {
    console.warn('Could not save settings:', error.message);
  }
}

// --- 8.6 Unsaved changes ---------------------------------------------------------

// Is it safe to continue? Yes if there are no changes. Otherwise asks the user:
// "Save" (continue if saving worked), "Don't Save" (continue), "Cancel" (stop).
async function confirmDiscardChanges() {
  if (!doc.isDirty) return true;

  const { response } = await dialog.showMessageBox(mainWindow, {
    type: 'warning',
    title: APP_NAME,
    message: 'Do you want to save the changes?',
    detail: `"${getDisplayName()}" has unsaved changes.`,
    buttons: ['Save', "Don't Save", 'Cancel'],
    defaultId: 0, // When Enter is pressed
    cancelId: 2, // When Esc is pressed or the dialog is closed
    noLink: true, // Windows: don't turn the buttons into large links
  });

  if (response === 0) return save();
  return response === 1;
}

// --- 8.1-8.3 File operations -----------------------------------------------------

// Reads a file from disk and turns it into a list. If it fails, it tells the
// user and returns null; the app does not crash.
async function readListFile(filePath, { silent = false } = {}) {
  try {
    const kind = getFileKind(filePath);
    if (!kind) throw new Error('Only .json, .txt and .md files can be opened.');

    const info = await stat(filePath);
    if (!info.isFile()) throw Object.assign(new Error('Not a file'), { code: 'EISDIR' });
    if (info.size > MAX_FILE_SIZE) throw new Error('The file is too large (1 MB at most).');

    const text = await readFile(filePath, 'utf8');
    return kind === 'list' ? parseList(text) : parseTextList(text);
  } catch (error) {
    if (!silent) {
      dialog.showErrorBox('Could not open the list', `${filePath}\n\n${describeFileError(error)}`);
    }
    return null;
  }
}

async function openPath(filePath, options) {
  const loaded = await readListFile(filePath, options);
  if (!loaded) return false;
  if (getFileKind(filePath) === 'list') {
    resetDocument(filePath, loaded);
  } else {
    // A text file was imported: so we don't overwrite it with JSON, we treat
    // it as a new, untitled, not yet saved list.
    resetDocument(null, loaded);
    doc.isDirty = true;
    updateDocumentState();
  }
  return true;
}

async function writeListFile(filePath) {
  try {
    await writeFile(filePath, serializeList(tasks), 'utf8');
    resetDocument(filePath);
    return true;
  } catch (error) {
    dialog.showErrorBox('Could not save the list', `${filePath}\n\n${describeFileError(error)}`);
    return false;
  }
}

async function save() {
  if (!doc.filePath) return saveAs();
  return writeListFile(doc.filePath);
}

async function saveAs() {
  const { canceled, filePath } = await dialog.showSaveDialog(mainWindow, {
    title: 'Save list',
    defaultPath: doc.filePath ?? path.join(app.getPath('documents'), 'todo.json'),
    filters: [{ name: 'Task lists', extensions: LIST_EXTENSIONS }],
  });
  if (canceled || !filePath) return false;
  return writeListFile(filePath);
}

const actions = {
  // Tasks (as in Chapter 7)
  addTask: (title) => setTasks(addTask(tasks, title)),
  toggleTask: (id) => setTasks(toggleTask(tasks, id)),
  removeTask: (id) => setTasks(removeTask(tasks, id)),
  clearCompleted: () => setTasks(clearCompleted(tasks)),
  focusNewTask: () => mainWindow?.webContents.send('menu:focus-new-task'),
  setTheme: (source) => {
    nativeTheme.themeSource = source;
    updateSettings({ theme: source });
  },

  // Files
  newList: async () => {
    if (await confirmDiscardChanges()) resetDocument(null, []);
  },
  openList: async () => {
    if (!(await confirmDiscardChanges())) return;
    const { canceled, filePaths } = await dialog.showOpenDialog(mainWindow, {
      title: 'Open list',
      defaultPath: app.getPath('documents'),
      properties: ['openFile'],
      filters: OPEN_FILTERS,
    });
    if (!canceled && filePaths.length > 0) await openPath(filePaths[0]);
  },
  save,
  saveAs,
  exportMarkdown: async () => {
    const { canceled, filePath } = await dialog.showSaveDialog(mainWindow, {
      title: 'Export as Markdown',
      defaultPath: path.join(app.getPath('documents'), 'todo.md'),
      filters: [{ name: 'Markdown', extensions: ['md'] }],
    });
    if (canceled || !filePath) return;
    try {
      await writeFile(filePath, toMarkdown(tasks), 'utf8');
    } catch (error) {
      dialog.showErrorBox('Could not export', describeFileError(error));
    }
  },
  showSettingsFolder: () => shell.showItemInFolder(getSettingsPath()),
};

// --- Window ------------------------------------------------------------------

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
    ...settings.bounds, // The size and position when last closed
    minWidth: 380,
    minHeight: 420,
    title: APP_NAME,
    show: false,
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#16181d' : '#f5f6f8',
    titleBarStyle: 'hidden',
    ...(isMac ? { trafficLightPosition: { x: 14, y: 12 } } : { titleBarOverlay: titleBarOverlay() }),
    webPreferences: {
      preload: PRELOAD,
    },
  });

  // We manage the window title; the page's <title> tag must not override it.
  mainWindow.on('page-title-updated', (event) => event.preventDefault());

  mainWindow.loadFile(INDEX_HTML);
  mainWindow.once('ready-to-show', () => {
    updateDocumentState();
    mainWindow.show();
  });

  // A file dropped outside the drop area must not navigate the window to that file.
  mainWindow.webContents.on('will-navigate', (event) => event.preventDefault());

  // Before closing: ask if there are unsaved changes.
  mainWindow.on('close', (event) => {
    updateSettings({ bounds: mainWindow.getNormalBounds() });
    if (!doc.isDirty || doc.allowClose) return;

    // Stop the close first, then ask the (asynchronous) question. The order
    // matters: preventDefault must be called right away, while the event is handled.
    event.preventDefault();
    confirmDiscardChanges().then((canClose) => {
      if (!canClose) return;
      doc.allowClose = true;
      mainWindow.close();
    });
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

nativeTheme.on('updated', () => {
  if (mainWindow && !isMac) mainWindow.setTitleBarOverlay(titleBarOverlay());
});

// --- IPC ---------------------------------------------------------------------

function isTrustedSender(event) {
  return event.senderFrame?.url === pathToFileURL(INDEX_HTML).href;
}

function registerIpcHandlers() {
  ipcMain.handle('tasks:list', (event) => (isTrustedSender(event) ? tasks : []));
  ipcMain.handle('document:get-state', () => getDocumentState());

  // 8.5 Drag and drop: the renderer sends the path of the dropped file.
  // This path is untrusted input; readListFile checks the extension, the
  // type and the size.
  ipcMain.handle('file:open-dropped', async (event, filePath) => {
    if (!isTrustedSender(event) || typeof filePath !== 'string') return false;
    if (!(await confirmDiscardChanges())) return false;
    return openPath(filePath);
  });

  const commands = {
    'tasks:add': (title) => actions.addTask(String(title)),
    'tasks:toggle': (id) => actions.toggleTask(String(id)),
    'tasks:clear-completed': () => actions.clearCompleted(),
    'tasks:show-context-menu': (id) => {
      const task = tasks.find((t) => t.id === id);
      if (task) buildTaskContextMenu(task, actions).popup({ window: mainWindow });
    },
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

app.whenReady().then(async () => {
  settings = await loadSettings();
  nativeTheme.themeSource = settings.theme;

  Menu.setApplicationMenu(buildAppMenu(actions));
  registerIpcHandlers();
  createWindow();

  // If the last opened list still exists, open it; if not, quietly start empty.
  if (settings.lastFile) {
    await openPath(settings.lastFile, { silent: true });
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      doc.allowClose = false;
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (!isMac) app.quit();
});
