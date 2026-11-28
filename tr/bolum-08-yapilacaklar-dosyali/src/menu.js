// Uygulama menüsü ve bağlam (sağ tık) menüsü şablonları.
import { Menu, nativeTheme, shell } from 'electron';

const isMac = process.platform === 'darwin';

// actions: main.js'in verdiği fonksiyonlar. Menü yalnızca onları çağırır;
// asıl işin nasıl yapıldığını bilmez.
export function buildAppMenu(actions) {
  const template = [
    // macOS'ta ilk menü her zaman uygulamanın adını taşır.
    ...(isMac ? [{ role: 'appMenu' }] : []),
    {
      label: 'Dosya',
      submenu: [
        { label: 'Yeni Liste', accelerator: 'CmdOrCtrl+Shift+N', click: () => actions.newList() },
        { label: 'Aç…', accelerator: 'CmdOrCtrl+O', click: () => actions.openList() },
        { type: 'separator' },
        { label: 'Kaydet', accelerator: 'CmdOrCtrl+S', click: () => actions.save() },
        { label: 'Farklı Kaydet…', accelerator: 'CmdOrCtrl+Shift+S', click: () => actions.saveAs() },
        { label: 'Markdown Olarak Dışa Aktar…', accelerator: 'CmdOrCtrl+E', click: () => actions.exportMarkdown() },
        { type: 'separator' },
        { label: 'Ayarlar Klasörünü Göster', click: () => actions.showSettingsFolder() },
        { type: 'separator' },
        isMac ? { role: 'close', label: 'Pencereyi Kapat' } : { role: 'quit', label: 'Çıkış' },
      ],
    },
    {
      label: 'Görev',
      submenu: [
        {
          label: 'Yeni Görev',
          accelerator: 'CmdOrCtrl+N',
          click: () => actions.focusNewTask(),
        },
        {
          label: 'Tamamlananları Temizle',
          accelerator: 'CmdOrCtrl+Shift+Backspace',
          click: () => actions.clearCompleted(),
        },
      ],
    },
    {
      label: 'Düzen',
      submenu: [
        { role: 'undo', label: 'Geri Al' },
        { role: 'redo', label: 'Yinele' },
        { type: 'separator' },
        { role: 'cut', label: 'Kes' },
        { role: 'copy', label: 'Kopyala' },
        { role: 'paste', label: 'Yapıştır' },
        { role: 'selectAll', label: 'Tümünü Seç' },
      ],
    },
    {
      label: 'Görünüm',
      submenu: [
        {
          label: 'Tema',
          submenu: [
            themeItem('system', 'Sistem ayarını izle', actions),
            themeItem('light', 'Açık', actions),
            themeItem('dark', 'Koyu', actions),
          ],
        },
        { type: 'separator' },
        { role: 'zoomIn', label: 'Yakınlaştır' },
        { role: 'zoomOut', label: 'Uzaklaştır' },
        { role: 'resetZoom', label: 'Gerçek Boyut' },
        { type: 'separator' },
        { role: 'reload', label: 'Yeniden Yükle' },
        { role: 'toggleDevTools', label: 'Geliştirici Araçları' },
      ],
    },
    {
      label: 'Yardım',
      submenu: [
        {
          label: 'Electron Belgeleri',
          click: () => shell.openExternal('https://www.electronjs.org/docs/latest'),
        },
      ],
    },
  ];

  return Menu.buildFromTemplate(template);
}

// Tema menüsündeki tek bir seçenek. "radio" türündeki öğelerden aynı
// alt menüde yalnızca biri işaretli olabilir.
function themeItem(source, label, actions) {
  return {
    label,
    type: 'radio',
    checked: nativeTheme.themeSource === source,
    click: () => actions.setTheme(source),
  };
}

// Bir göreve sağ tıklanınca açılan menü.
export function buildTaskContextMenu(task, actions) {
  return Menu.buildFromTemplate([
    {
      label: task.done ? 'Tamamlanmadı olarak işaretle' : 'Tamamlandı olarak işaretle',
      click: () => actions.toggleTask(task.id),
    },
    { type: 'separator' },
    {
      label: 'Sil',
      click: () => actions.removeTask(task.id),
    },
  ]);
}
