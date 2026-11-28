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
const APP_NAME = 'Yapılacaklar';

const OPEN_FILTERS = [
  { name: 'Görev listeleri ve metin dosyaları', extensions: [...LIST_EXTENSIONS, ...TEXT_EXTENSIONS] },
  { name: 'Görev listeleri', extensions: LIST_EXTENSIONS },
  { name: 'Metin dosyaları', extensions: TEXT_EXTENSIONS },
];

let mainWindow = null;
let settings = null;
let tasks = [];

// Açık listenin durumu. Dosya yolu ana süreçte kalır (Bölüm 9'da da öyle).
const doc = {
  filePath: null, // Henüz kaydedilmemiş yeni liste için null
  isDirty: false, // Kaydedilmemiş değişiklik var mı?
  allowClose: false, // Kullanıcı "kaydetme, kapat" dedi mi?
};

// --- Durum ---------------------------------------------------------------------

function getDisplayName() {
  return doc.filePath ? path.basename(doc.filePath) : 'Adsız liste';
}

// İşleyiciye gönderilen özet: tam yol değil, yalnızca dosya adı.
function getDocumentState() {
  return { fileName: getDisplayName(), isDirty: doc.isDirty };
}

// Pencere başlığını ve sayfadaki başlık çubuğunu güncel tutar.
function updateDocumentState() {
  if (!mainWindow) return;
  const mark = doc.isDirty ? '• ' : '';
  mainWindow.setTitle(`${mark}${getDisplayName()} — ${APP_NAME}`);
  mainWindow.setDocumentEdited(doc.isDirty); // macOS: kapatma düğmesinde nokta
  mainWindow.webContents.send('document:changed', getDocumentState());
}

// Listeyi değiştiren her şey buradan geçer. Kullanıcının yaptığı her
// değişiklik belgeyi "kaydedilmedi" durumuna getirir.
function setTasks(nextTasks, { dirty = true } = {}) {
  tasks = nextTasks;
  if (dirty) doc.isDirty = true;
  mainWindow?.webContents.send('tasks:changed', tasks);
  updateDocumentState();
}

// Yeni bir belgeyle temiz bir başlangıç (yeni liste, açma, kaydetme sonrası).
function resetDocument(filePath, nextTasks = tasks) {
  doc.filePath = filePath;
  doc.isDirty = false;
  setTasks(nextTasks, { dirty: false });
  if (filePath) {
    app.addRecentDocument(filePath); // Windows atlama listesi, macOS Dock menüsü
    updateSettings({ lastFile: filePath });
  }
}

async function updateSettings(changes) {
  settings = { ...settings, ...changes };
  try {
    await saveSettings(settings);
  } catch (error) {
    console.warn('Ayarlar kaydedilemedi:', error.message);
  }
}

// --- 8.6 Kaydedilmemiş değişiklikler ----------------------------------------------

// Devam etmek güvenli mi? Değişiklik yoksa evet. Varsa kullanıcıya sorar:
// "Kaydet" (kaydedebildiyse devam), "Kaydetme" (devam), "İptal" (dur).
async function confirmDiscardChanges() {
  if (!doc.isDirty) return true;

  const { response } = await dialog.showMessageBox(mainWindow, {
    type: 'warning',
    title: APP_NAME,
    message: 'Değişiklikler kaydedilsin mi?',
    detail: `"${getDisplayName()}" listesinde kaydedilmemiş değişiklikler var.`,
    buttons: ['Kaydet', 'Kaydetme', 'İptal'],
    defaultId: 0, // Enter'a basılınca
    cancelId: 2, // Esc'ye basılınca ya da diyalog kapatılınca
    noLink: true, // Windows: düğmeleri büyük bağlantılara çevirme
  });

  if (response === 0) return save();
  return response === 1;
}

// --- 8.1-8.3 Dosya işlemleri ----------------------------------------------------

// Diskteki bir dosyayı okuyup listeye çevirir. Başarısız olursa kullanıcıya
// anlatır ve null döner; uygulama çökmez.
async function readListFile(filePath, { silent = false } = {}) {
  try {
    const kind = getFileKind(filePath);
    if (!kind) throw new Error('Yalnızca .json, .txt ve .md dosyaları açılabilir.');

    const info = await stat(filePath);
    if (!info.isFile()) throw Object.assign(new Error('Dosya değil'), { code: 'EISDIR' });
    if (info.size > MAX_FILE_SIZE) throw new Error('Dosya çok büyük (en fazla 1 MB).');

    const text = await readFile(filePath, 'utf8');
    return kind === 'list' ? parseList(text) : parseTextList(text);
  } catch (error) {
    if (!silent) {
      dialog.showErrorBox('Liste açılamadı', `${filePath}\n\n${describeFileError(error)}`);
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
    // Metin dosyası içe aktarıldı: Onu JSON olarak üzerine yazmamak için
    // yeni, adsız ve henüz kaydedilmemiş bir liste gibi davranıyoruz.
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
    dialog.showErrorBox('Liste kaydedilemedi', `${filePath}\n\n${describeFileError(error)}`);
    return false;
  }
}

async function save() {
  if (!doc.filePath) return saveAs();
  return writeListFile(doc.filePath);
}

async function saveAs() {
  const { canceled, filePath } = await dialog.showSaveDialog(mainWindow, {
    title: 'Listeyi kaydet',
    defaultPath: doc.filePath ?? path.join(app.getPath('documents'), 'yapilacaklar.json'),
    filters: [{ name: 'Görev listeleri', extensions: LIST_EXTENSIONS }],
  });
  if (canceled || !filePath) return false;
  return writeListFile(filePath);
}

const actions = {
  // Görevler (Bölüm 7'deki gibi)
  addTask: (title) => setTasks(addTask(tasks, title)),
  toggleTask: (id) => setTasks(toggleTask(tasks, id)),
  removeTask: (id) => setTasks(removeTask(tasks, id)),
  clearCompleted: () => setTasks(clearCompleted(tasks)),
  focusNewTask: () => mainWindow?.webContents.send('menu:focus-new-task'),
  setTheme: (source) => {
    nativeTheme.themeSource = source;
    updateSettings({ theme: source });
  },

  // Dosyalar
  newList: async () => {
    if (await confirmDiscardChanges()) resetDocument(null, []);
  },
  openList: async () => {
    if (!(await confirmDiscardChanges())) return;
    const { canceled, filePaths } = await dialog.showOpenDialog(mainWindow, {
      title: 'Liste aç',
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
      title: 'Markdown olarak dışa aktar',
      defaultPath: path.join(app.getPath('documents'), 'yapilacaklar.md'),
      filters: [{ name: 'Markdown', extensions: ['md'] }],
    });
    if (canceled || !filePath) return;
    try {
      await writeFile(filePath, toMarkdown(tasks), 'utf8');
    } catch (error) {
      dialog.showErrorBox('Dışa aktarılamadı', describeFileError(error));
    }
  },
  showSettingsFolder: () => shell.showItemInFolder(getSettingsPath()),
};

// --- Pencere -----------------------------------------------------------------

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
    ...settings.bounds, // Son kapatıldığı boyut ve yer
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

  // Pencere başlığını biz yönetiyoruz; sayfanın <title> etiketi onu ezmesin.
  mainWindow.on('page-title-updated', (event) => event.preventDefault());

  mainWindow.loadFile(INDEX_HTML);
  mainWindow.once('ready-to-show', () => {
    updateDocumentState();
    mainWindow.show();
  });

  // Sayfanın dışına bırakılan bir dosya pencereyi o dosyaya götürmesin.
  mainWindow.webContents.on('will-navigate', (event) => event.preventDefault());

  // Kapatılmadan önce: kaydedilmemiş değişiklik varsa sor.
  mainWindow.on('close', (event) => {
    updateSettings({ bounds: mainWindow.getNormalBounds() });
    if (!doc.isDirty || doc.allowClose) return;

    // Önce kapanmayı durdur, sonra (asenkron) soruyu sor. Sıra önemli:
    // preventDefault, olay işlenirken hemen çağrılmalıdır.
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

  // 8.5 Sürükle-bırak: işleyici bırakılan dosyanın yolunu gönderir.
  // Bu yol güvenilmeyen girdidir; readListFile uzantıyı, türü ve
  // boyutu kontrol eder.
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

  // Son açılan liste hâlâ duruyorsa onu aç; açılamazsa sessizce boş başla.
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
