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
        { type: 'separator' },
        // Windows ve Linux'ta "Çıkış" burada durur; macOS'ta appMenu'de.
        isMac ? { role: 'close', label: 'Pencereyi Kapat' } : { role: 'quit', label: 'Çıkış' },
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
